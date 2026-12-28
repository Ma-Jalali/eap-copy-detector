/* Compares one essay with the readings. Everything here is pure text work and
   runs in the browser.

   Three things are looked for:
     copied   a run of words that also appears, in the same order, in a reading
     similar  a stretch that follows a reading closely with some words changed
     quoted   text inside quotation marks, which is reported but not counted
              as copied
   Copied and similar stretches that touch are reported as one passage. */

import { STOP, stem, senseIds, related } from "./words";

/* ── text ── */
export const norm = (w) => w.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");

export function tokenize(text) {
  const out = []; const re = /\S+/g; let m;
  while ((m = re.exec(text)) !== null) {
    /* "parks—which" is two words */
    let at = m.index;
    m[0].split(/([\u2013\u2014/]|--)/).forEach((w) => {
      const n = norm(w);
      if (n) out.push({ n, s: at, e: at + w.length });
      at += w.length;
    });
  }
  return out;
}
export const countWords = (text) => tokenize(text).length;

const ABBR = /(?:\b(?:al|e\.g|i\.e|etc|cf|vs|dr|mr|mrs|ms|prof|st|fig|no|vol|ed|eds|pp?|approx)|\b[A-Z])\.$/i;
export function splitSentences(text) {
  const out = []; let from = 0;
  const push = (to) => {
    let a = from, b = to;
    while (a < b && /\s/.test(text[a])) a++;
    while (b > a && /\s/.test(text[b - 1])) b--;
    if (b > a) out.push({ s: a, e: b });
    from = to;
  };
  const re = /\n+|[.!?]+["'\u201D\u2019)\]]*(?=\s)/g; let m;
  while ((m = re.exec(text)) !== null) {
    const end = m.index + m[0].length;
    if (m[0][0] !== "\n") {
      if (m[0][0] === "." && ABBR.test(text.slice(Math.max(0, m.index - 8), m.index + 1))) continue;
      if (/^\s+[a-z(]/.test(text.slice(end, end + 4)) && !/^\s*\n/.test(text.slice(end, end + 4))) continue;
    }
    push(end);
  }
  push(text.length);
  return out;
}

/* double quotation marks, and the single marks common in Australian writing */
const QUOTES = /\u201C[^\u201C\u201D\n]{6,}\u201D|"[^"\n]{6,}"|\u2018(?:[^\u2018\u2019\n]|\u2019(?=[A-Za-z])){12,}\u2019(?![A-Za-z])|(^|[^A-Za-z0-9])'(?:[^'\n]|'(?=[A-Za-z])){12,}'(?![A-Za-z])/gm;
const quoteRanges = (text) => [...text.matchAll(QUOTES)].map((m) => ({ s: m.index + (m[1] || "").length, e: m.index + m[0].length }));

const CITATION = /\([^()]*\b(?:1[89]\d{2}|20\d{2}|n\.d\.)[a-z]?[^()]*\)|\[\d+(?:\s*[,\u2013-]\s*\d+)*\]|\([A-Z][\w'\u2019-]+(?: (?:and|&) [A-Z][\w'\u2019-]+| et al\.)?,? \d{1,4}\)/;

/* the reference list is left out: everyone's list matches everyone else's */
export function bodyEnd(text) {
  const re = /^[ \t]*(?:\d+\.?[ \t]*)?(?:references?|reference list|list of references|bibliography|works cited)[ \t]*:?[ \t]*$/gim;
  let m, at = text.length;
  while ((m = re.exec(text)) !== null) if (m.index > text.length * 0.1) at = m.index;
  return at;
}

/* ── levels a user can choose between ── */
export const LEVELS = {
  strict: { run: 3, words: 3, score: 0.54 },
  normal: { run: 4, words: 4, score: 0.6 },
  relaxed: { run: 7, words: 5, score: 0.7 },
};

const isContent = (n) => !STOP.has(n) && (n.length > 2 || /\d/.test(n));

/* ── preparing the readings once, so a whole class can be checked quickly ── */
export function prepareReadings(readings) {
  const index = new Map(); const byKey = new Map(); const df = new Map();
  const src = readings.map((r, si) => {
    const tk = tokenize(r.text).map((t) => ({ ...t, st: stem(t.n), c: isContent(t.n) }));
    tk.forEach((t, j) => { if (!index.has(t.n)) index.set(t.n, []); index.get(t.n).push([si, j]); });
    let k = 0;
    const sents = splitSentences(r.text).map((s, id) => {
      while (k < tk.length && tk[k].e <= s.s) k++;
      const from = k;
      while (k < tk.length && tk[k].s < s.e) k++;
      const seen = new Set();
      for (let j = from; j < k; j++) if (tk[j].c) seen.add(tk[j].st);
      seen.forEach((st) => {
        df.set(st, (df.get(st) || 0) + 1);
        [st, ...(senseIds(st) || [])].forEach((key) => {
          if (!byKey.has(key)) byKey.set(key, []);
          byKey.get(key).push([si, id]);
        });
      });
      return { ...s, from, to: k };
    });
    return { name: r.name, text: r.text, tk, sents };
  });
  /* words that run all through the readings are the topic, not the wording */
  const total = src.reduce((a, s) => a + s.sents.length, 0);
  const weight = (st) => {
    const d = df.get(st) || 0;
    if (d <= 2) return 1;
    return Math.max(0.4, 1 - 0.18 * (d - 2) - Math.max(0, d / total - 0.2));
  };
  return { src, index, byKey, weight };
}

/* ── lining up two stretches of words ──
   Returns, for each essay word, the reading word it corresponds to and how:
   "same" (the word or another form of it), "syn" (a word of like meaning) or
   "sub" (a different word sitting in the same slot). */
function align(E, S) {
  const n = E.length, m = S.length;
  const pairScore = (a, b) => {
    if (a.n === b.n) return a.c ? 3 : 1;
    if (!a.c || !b.c) return 0;
    if (a.st === b.st) return 2.8;
    return related(a.st, b.st) ? 2.2 : 0;
  };
  const W = m + 1;
  const D = new Float32Array((n + 1) * W);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const p = pairScore(E[i - 1], S[j - 1]);
    let best = Math.max(D[(i - 1) * W + j], D[i * W + j - 1]);
    if (p) best = Math.max(best, D[(i - 1) * W + j - 1] + p);
    D[i * W + j] = best;
  }
  const map = new Array(n).fill(-1);
  for (let i = n, j = m; i > 0 && j > 0;) {
    const p = pairScore(E[i - 1], S[j - 1]);
    if (p && Math.abs(D[i * W + j] - (D[(i - 1) * W + j - 1] + p)) < 1e-3) { map[i - 1] = j - 1; i--; j--; }
    else if (D[(i - 1) * W + j] >= D[i * W + j - 1]) i--; else j--;
  }
  const used = new Set(map.filter((x) => x >= 0));
  const kind = map.map((j, i) => (j < 0 ? null : E[i].n === S[j].n || E[i].st === S[j].st ? "same" : "syn"));
  const moved = new Array(n).fill(false);

  /* words kept but moved elsewhere in the sentence */
  for (let i = 0; i < n; i++) {
    if (map[i] >= 0 || !E[i].c) continue;
    let pick = -1, how = null;
    for (let j = 0; j < m; j++) {
      if (used.has(j) || !S[j].c) continue;
      if (E[i].st === S[j].st) { pick = j; how = "same"; break; }
      if (pick < 0 && related(E[i].st, S[j].st)) { pick = j; how = "syn"; }
    }
    if (pick >= 0) { map[i] = pick; kind[i] = how; moved[i] = true; used.add(pick); }
  }
  /* small words count only when they sit beside another word that matches */
  for (let i = 0; i < n; i++) {
    if (map[i] < 0 || E[i].c) continue;
    const near = (d) => map[i + d] === map[i] + d && (E[i + d].c || map[i + 2 * d] === map[i] + 2 * d);
    if (!(i > 0 && near(-1)) && !(i < n - 1 && near(1))) { used.delete(map[i]); map[i] = -1; kind[i] = null; }
  }
  /* one word swapped for another between two that stayed put */
  for (let i = 1; i < n - 1; i++) {
    if (map[i] >= 0 || !E[i].c || map[i - 1] < 0 || map[i + 1] < 0) continue;
    const j = map[i - 1] + 1;
    if (map[i + 1] === j + 1 && !used.has(j) && S[j].c) { map[i] = j; kind[i] = "sub"; used.add(j); }
  }
  return { map, kind, moved };
}

const VALUE = { same: 1, syn: 0.9, sub: 0.35 };

/* how closely does essay sentence E follow reading stretch S? */
function closeness(E, S, weight, level) {
  const al = align(E, S);
  /* the part of the sentence where the resemblance is: a student's own
     opening such as "In my view" should not be marked */
  let best = null, sum = 0, from = 0;
  for (let i = 0; i < E.length; i++) {
    const w = E[i].c ? weight(E[i].st) : 0;
    const gain = al.kind[i] ? (E[i].c ? w * VALUE[al.kind[i]] : 0.12) : E[i].c ? -0.7 : -0.04;
    if (sum <= 0) { sum = 0; from = i; }
    sum += gain;
    if (sum > 0 && (!best || sum > best.sum)) best = { sum, from, to: i };
  }
  if (!best) return null;
  let hit = 0, all = 0, got = 0, inOrder = 0, lo = Infinity, hi = -1;
  for (let i = best.from; i <= best.to; i++) {
    if (!E[i].c) continue;
    const w = weight(E[i].st), k = al.kind[i];
    all += w;
    if (!k) continue;
    got += w * VALUE[k];
    if (k !== "sub") { hit++; if (!al.moved[i]) inOrder++; }
    lo = Math.min(lo, al.map[i]); hi = Math.max(hi, al.map[i]);
  }
  if (hit < level.words || got < level.words * 0.7) return null;
  const taken = new Map();
  for (let i = best.from; i <= best.to; i++) if (al.map[i] >= 0) taken.set(al.map[i], VALUE[al.kind[i]]);
  let sAll = 0, sGot = 0;
  for (let j = lo; j <= hi; j++) if (S[j].c) { const w = weight(S[j].st); sAll += w; sGot += w * (taken.get(j) || 0); }
  const score = Math.sqrt((got / all) * (sGot / sAll)) * (0.82 + 0.18 * (inOrder / hit));
  return score >= level.score ? { score, from: best.from, to: best.to, lo, hi } : null;
}

/* ── the comparison ── */
export function analyse(essay, prepared, { level = "normal", minRun = 0, skipQuotes = true, ignored = [] } = {}) {
  const L = minRun ? { ...LEVELS[minRun <= 3 ? "strict" : "normal"], run: minRun } : LEVELS[level];
  const { src, index, byKey, weight } = prepared;
  const end = bodyEnd(essay);
  const body = essay.slice(0, end);
  const tk = tokenize(body).map((t) => ({ ...t, st: stem(t.n), c: isContent(t.n) }));
  const n = tk.length;

  const quotes = quoteRanges(body).filter((q) => countWords(body.slice(q.s, q.e)) >= 3);
  const quoted = tk.map((t) => quotes.some((q) => t.s < q.e && t.e > q.s));
  const skip = quoted.map((q) => q && skipQuotes);

  /* 1. runs of identical words, longest first */
  const run = new Array(n).fill(0), rs = new Array(n).fill(-1), rj = new Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    if (skip[i]) continue;
    for (const [si, j] of index.get(tk[i].n) || []) {
      const S = src[si].tk;
      if (i > 0 && j > 0 && !skip[i - 1] && tk[i - 1].n === S[j - 1].n) continue; /* already seen from its start */
      let len = 0, content = false;
      while (i + len < n && j + len < S.length && !skip[i + len] && tk[i + len].n === S[j + len].n) { content = content || tk[i + len].c; len++; }
      if (len < L.run || !content) continue;
      for (let k = 0; k < len; k++) if (len > run[i + k]) { run[i + k] = len; rs[i + k] = si; rj[i + k] = j + k; }
    }
  }
  /* one passage is never longer than one sentence, so each can be dealt with
     on its own; a word or two left over at an edge stays with its neighbour */
  const sents = splitSentences(body); let p = 0;
  const home = new Array(n).fill(-1);
  sents.forEach((s, id) => {
    while (p < n && tk[p].e <= s.s) p++;
    s.from = p;
    while (p < n && tk[p].s < s.e) home[p++] = id;
    s.to = p;
  });
  const parts = [];
  for (let i = 0; i < n; i++) {
    if (rs[i] < 0) continue;
    let k = i;
    while (k + 1 < n && rs[k + 1] === rs[i] && rj[k + 1] === rj[k] + 1 && home[k + 1] === home[k]) k++;
    parts.push({ kind: "copied", si: rs[i], a: i, b: k, lo: rj[i], hi: rj[k], score: 1, scrap: k - i < 2 });
    i = k;
  }

  /* 2. sentences that follow a reading closely */
  sents.forEach((s) => {
    s.cited = CITATION.test(body.slice(s.s, s.e));
    const at = []; for (let i = s.from; i < s.to; i++) if (!skip[i]) at.push(i);
    const E = at.map((i) => tk[i]);
    if (E.filter((t) => t.c).length < L.words) return;
    const votes = new Map();
    new Set(E.filter((t) => t.c).map((t) => t.st)).forEach((st) => {
      const seen = new Set();
      [st, ...(senseIds(st) || [])].forEach((key) => (byKey.get(key) || []).forEach(([si, id]) => seen.add(si * 1e6 + id)));
      seen.forEach((key) => votes.set(key, (votes.get(key) || 0) + 1));
    });
    let best = null;
    const attempt = (si, a, b) => {
      const S = src[si].tk.slice(src[si].sents[a].from, src[si].sents[b].to);
      if (!S.length || S.length > 160) return;
      const r = closeness(E, S, weight, L);
      if (r && (!best || r.score * (r.to - r.from + 6) > best.score * (best.to - best.from + 6))) best = { ...r, si, base: src[si].sents[a].from };
    };
    /* look closely only at the reading sentences that share the most words */
    const likely = [];
    votes.forEach((v, key) => {
      const id = key % 1e6, next = votes.get(key + 1) || 0;
      if (v >= L.words - 1) likely.push([v, key, 0]);
      if (src[Math.floor(key / 1e6)].sents[id + 1] && v + next >= L.words && v >= 2 && next >= 2) likely.push([v + next - 1, key, 1]);
    });
    likely.sort((x, y) => y[0] - x[0]);
    likely.slice(0, 40).forEach(([, key, more]) => attempt(Math.floor(key / 1e6), key % 1e6, (key % 1e6) + more));
    if (best) parts.push({ kind: "similar", si: best.si, a: at[best.from], b: at[best.to], lo: best.base + best.lo, hi: best.base + best.hi, score: best.score });
  });

  /* 3. join parts that touch and come from the same place */
  parts.sort((x, y) => x.a - y.a || y.b - x.b);
  const joined = [];
  parts.forEach((q) => {
    const into = joined.find((g) => g.si === q.si && q.a <= g.b + 4 && q.b >= g.a - 4 &&
      home[q.a] === home[g.b] &&
      q.lo <= g.hi + 25 && q.hi >= g.lo - 25);
    if (into) {
      into.a = Math.min(into.a, q.a); into.b = Math.max(into.b, q.b);
      into.lo = Math.min(into.lo, q.lo); into.hi = Math.max(into.hi, q.hi);
      into.score = Math.max(into.score, q.score);
    } else if (q.kind === "copied" || !parts.some((r) => r.kind === "copied" && r.si !== q.si && r.a <= q.b && r.b >= q.a)) {
      joined.push({ ...q });
    } else {
      /* another reading was copied from here: keep the copied part only */
      const clash = parts.some((r) => r.kind === "copied" && r.si !== q.si && r.a <= q.a + 2 && r.b >= q.b - 2);
      if (!clash) joined.push({ ...q, yields: true });
    }
  });

  for (let i = 0; i < joined.length; i++) {
    const q = joined[i];
    if (!q.scrap || q.b - q.a >= 2) continue;
    const next = joined.find((g) => g !== q && g.si === q.si && (g.b === q.a - 1 || g.a === q.b + 1));
    if (!next) continue;
    next.a = Math.min(next.a, q.a); next.b = Math.max(next.b, q.b);
    next.lo = Math.min(next.lo, q.lo); next.hi = Math.max(next.hi, q.hi);
    joined.splice(i--, 1);
  }

  /* 4. mark every word once: copied wins over similar */
  const mark = new Array(n).fill(null), at = new Array(n).fill(-1);
  const ig = new Set(ignored);
  const passages = [];
  joined.sort((x, y) => x.a - y.a || x.b - y.b);
  joined.forEach((g) => {
    while (g.a <= g.b && (at[g.a] >= 0 || (g.yields && rs[g.a] >= 0 && rs[g.a] !== g.si))) g.a++;
    while (g.b >= g.a && (at[g.b] >= 0 || (g.yields && rs[g.b] >= 0 && rs[g.b] !== g.si))) g.b--;
    if (g.b < g.a) return;
    let copied = 0, similar = 0, longest = 0, streak = 0;
    const own = [];
    for (let i = g.a; i <= g.b; i++) {
      if (skip[i] || at[i] >= 0) { streak = 0; continue; }
      own.push(i);
      /* exact words count as copied whichever reading they came from */
      if (rs[i] >= 0) { copied++; streak++; longest = Math.max(longest, streak); } else { similar++; streak = 0; }
    }
    const text = body.slice(tk[g.a].s, tk[g.b].e);
    const key = `${g.si}:${tk.slice(g.a, g.b + 1).map((t) => t.n).join(" ")}`;
    if (ig.has(key)) { passages.push({ key, ignored: true, text, si: g.si }); return; }
    const id = passages.length;
    own.forEach((i) => { at[i] = id; mark[i] = rs[i] >= 0 ? "copied" : "similar"; });
    const S = src[g.si];
    const first = S.sents.find((s) => g.lo >= s.from && g.lo < s.to), last = S.sents.find((s) => g.hi >= s.from && g.hi < s.to);
    const es = sents.filter((s) => s.from <= g.b && s.to > g.a);
    passages.push({
      key, text, si: g.si, a: g.a, b: g.b, start: tk[g.a].s, end: tk[g.b].e, copied, similar, longest,
      kind: copied >= similar ? "copied" : "similar",
      srcStart: S.tk[g.lo].s, srcEnd: S.tk[g.hi].e, lo: g.lo, hi: g.hi,
      srcView: [first.s, last.e],
      sentence: [es[0].s, es[es.length - 1].e],
      cited: es.every((s) => s.cited) || CITATION.test(body.slice(es[es.length - 1].e, es[es.length - 1].e + 60).split(/[.\n]/)[0]),
    });
  });
  const kept = passages.filter((x) => !x.ignored);
  kept.forEach((x, i) => { x.n = i + 1; });
  const renumber = new Map(); passages.forEach((x, i) => { if (!x.ignored) renumber.set(i, x.n); });

  const quoteInfo = quotes.map((q) => {
    const s = sents.filter((x) => x.s < q.e && x.e > q.s);
    const words = tk.filter((t) => t.s < q.e && t.e > q.s);
    return { ...q, words: words.length, cited: s.some((x) => x.cited) };
  });

  const count = (k) => mark.filter((m) => m === k).length;
  const copied = count("copied"), similar = count("similar");
  const inQuotes = skipQuotes ? quoted.filter(Boolean).length : 0;
  return {
    essay, bodyEnd: end, passages: kept, ignored: passages.filter((x) => x.ignored), quotes: quoteInfo,
    total: n, copied, similar, quoted: inQuotes, clear: n - copied - similar - inQuotes,
    longest: kept.reduce((a, b) => Math.max(a, b.longest), 0),
    words: tk.map((t, i) => ({ s: t.s, e: t.e, mark: mark[i], n: at[i] >= 0 ? renumber.get(at[i]) : null, quoted: skip[i] })),
  };
}

/* word-by-word view of one passage beside the reading it came from */
export function comparePassage(result, passage, prepared) {
  const S = prepared.src[passage.si];
  const E = tokenize(result.essay.slice(passage.start, passage.end)).map((t) => ({ ...t, s: t.s + passage.start, e: t.e + passage.start, st: stem(t.n), c: isContent(t.n) }));
  const R = S.tk.slice(passage.lo, passage.hi + 1);
  const { map } = align(E, R);
  const copied = new Set(result.words.filter((w) => w.mark === "copied" && w.n === passage.n).map((w) => w.s));
  const left = [], right = [], changes = [];
  E.forEach((t, i) => {
    if (map[i] < 0 && !copied.has(t.s)) return;
    const j = map[i], swapped = j >= 0 && R[j].n !== t.n;
    const how = copied.has(t.s) ? "copied" : swapped ? "changed" : "same";
    left.push({ s: t.s, e: t.e, how });
    if (j >= 0) right.push({ s: R[j].s, e: R[j].e, how });
    if (swapped) changes.push([S.text.slice(R[j].s, R[j].e), result.essay.slice(t.s, t.e)].map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")));
  });
  right.sort((a, b) => a.s - b.s);
  const seen = new Set();
  return { left, right, changes: changes.filter(([a, b]) => { const k = `${a}|${b}`.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }) };
}
