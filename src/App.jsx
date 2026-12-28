import { useState, useEffect, useRef, useCallback, useLayoutEffect } from "react";
import { analyse, comparePassage, countWords, prepareReadings } from "./lib/engine";
import { ACCEPT, nameFromFile, readFile } from "./lib/files";
import { EXAMPLE_ESSAY, EXAMPLE_READINGS } from "./lib/example";
import logo from "./assets/sydney-white.webp";

/* ═══════════ TYPE: one face for each job ═══════════ */
const DISPLAY = "'Instrument Serif', 'Newsreader Variable', Georgia, serif";   /* titles and figures */
const SERIF = "'Newsreader Variable', Georgia, serif";                         /* the essay and the readings */
const SANS = "'Instrument Sans Variable', system-ui, sans-serif";              /* controls and labels */

/* ═══════════ PALETTE — library cloth, paper, marking inks ═══════════ */
const GROUND = "#E8EBE4";
const GROUND_2 = "#DFE3D9";
const PAPER = "#FCFCFA";
const RULE = "#D7DBD1";
const RULE_2 = "#BFC5B8";
const INK = "#22291F";
const TEXT = "#1C1F1A";
const TEXT_2 = "#565C50";
const TEXT_3 = "#8A9082";
const RED = "#E64626";

/* one marking ink per reading, used wherever that reading appears */
const INKS = [
  { line: "#E64626", fill: "#FBDCD2", glow: "#F6B5A2" },
  { line: "#2B5C8A", fill: "#D8E4EF", glow: "#A8C4DC" },
  { line: "#17706A", fill: "#D4E7E4", glow: "#9CCCC6" },
  { line: "#6B4A94", fill: "#E3DAF0", glow: "#BFA8DC" },
  { line: "#A87410", fill: "#F5E5C6", glow: "#E3C489" },
  { line: "#8E3552", fill: "#F2D9E1", glow: "#DBA9BB" },
];

const MAX_READINGS = 10;
const KEEP = "essay-copy-detector";

/* neighbouring words of one kind share a mark */
function joinWords(list, text) {
  const out = [];
  list.forEach((w) => {
    const last = out[out.length - 1];
    if (last && last.kind === w.kind && /^\s*$/.test(text.slice(last.e, w.s))) last.e = w.e; else out.push({ ...w });
  });
  return out;
}

/* ═══════════ THE COMPARISON, in the shape the page draws ═══════════ */
function findAll(essay, used, minW, skipQuotes) {
  const prepared = prepareReadings(used);
  const r = analyse(essay, prepared, { minRun: minW, skipQuotes });
  /* only the words that line up with the reading are marked and counted */
  const kindOf = (w) => ({ s: w.s, e: w.e, kind: w.how === "copied" ? "copied" : "similar" });
  const matches = r.passages.map((p) => {
    const beside = comparePassage(r, p, prepared);
    const similar = beside.left.filter((w) => w.how !== "copied").length;
    return {
      n: p.n, src: p.si, kind: p.kind, start: p.start, end: p.end, srcStart: p.srcStart, srcEnd: p.srcEnd,
      words: p.copied + similar, copied: p.copied, similar,
      parts: joinWords(beside.left.map(kindOf), essay),
      srcParts: joinWords(beside.right.map(kindOf), used[p.si].text),
    };
  });
  const perSource = used.map(() => 0);
  matches.forEach((m) => { perSource[m.src] += m.words; });
  return {
    matches, perSource, total: r.total, copied: r.copied, similar: matches.reduce((a, m) => a + m.similar, 0), longest: r.longest, minW,
    essay, srcTexts: used.map((s) => s.text), names: used.map((s, i) => s.name.trim() || `Reading ${i + 1}`),
  };
}

/* ═══════════ ICONS ═══════════ */
const svg = (paths, c, s, extra) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7"
       strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    {paths.map((d, i) => <path key={i} d={d} />)}{extra}
  </svg>
);
const I = {
  up: (c, s = 14) => svg(["M18 15l-6-6-6 6"], c, s),
  down: (c, s = 14) => svg(["M6 9l6 6 6-6"], c, s),
  save: (c, s = 14) => svg(["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "M7 10l5 5 5-5", "M12 15V3"], c, s),
  print: (c, s = 14) => svg(["M6 9V2h12v7", "M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2", "M6 14h12v8H6z"], c, s),
  plus: (c, s = 14) => svg(["M12 5v14", "M5 12h14"], c, s),
  x: (c, s = 14) => svg(["M18 6L6 18", "M6 6l12 12"], c, s),
  back: (c, s = 14) => svg(["M19 12H5", "M12 19l-7-7 7-7"], c, s),
  search: (c, s = 14) => svg(["M21 21l-4.3-4.3"], c, s, <circle cx="11" cy="11" r="7" />),
  book: (c, s = 14) => svg(["M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z", "M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z"], c, s),
  file: (c, s = 14) => svg(["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5", "M12 17v-6", "M9.5 13.500L12 11l2.500 2.500"], c, s),
  info: (c, s = 14) => svg(["M12 16v-4.5", "M12 8.2h.01"], c, s, <circle cx="12" cy="12" r="9" />),
};

/* a small hint that appears on hover or keyboard focus */
function Hint({ tip, left }) {
  return (
    <span className={`tip${left ? " tip-l" : ""}`} data-tip={tip} tabIndex={0} role="note" aria-label={tip}
          style={{ display: "inline-flex", alignItems: "center", lineHeight: 0, cursor: "help", color: TEXT_3 }}>
      {I.info("currentColor", 15)}
    </span>
  );
}

/* ═══════════ MARKED TEXT ═══════════ */
function MarkedText({ text, regions, activeId, onPick, pane }) {
  const out = [];
  let pos = 0;
  /* two essay matches can trace to one stretch of source: merge and keep both numbers */
  const sorted = [];
  [...regions].sort((a, b) => a.from - b.from).forEach((r) => {
    const last = sorted[sorted.length - 1];
    if (last && r.from < last.to) {
      last.to = Math.max(last.to, r.to);
      last.ns.push(r.n);
      last.words = Math.max(last.words, r.words);
      last.parts = last.parts.concat(r.parts);
    } else {
      sorted.push({ from: r.from, to: r.to, src: r.src, ns: [r.n], words: r.words, kind: r.kind, parts: [...r.parts] });
    }
  });

  sorted.forEach((r, k) => {
    if (pos < r.from) out.push(<span key={`g${k}`}>{text.slice(pos, r.from)}</span>);
    const c = INKS[r.src % INKS.length];
    const on = r.ns.includes(activeId);
    const label = r.ns.join(",");
    /* inside a match: copied words are shaded, reworded ones dotted */
    const inner = []; let p = r.from;
    r.parts.sort((a, b) => a.s - b.s).forEach((x, q) => {
      if (x.e <= p) return;
      const s = Math.max(x.s, p);
      if (s > p) inner.push(text.slice(p, s));
      inner.push(<span key={q} className={x.kind === "copied" ? "cp" : "rw"}>{text.slice(s, Math.min(x.e, r.to))}</span>);
      p = Math.min(x.e, r.to);
    });
    if (p < r.to) inner.push(text.slice(p, r.to));
    out.push(
      <mark key={`m${k}`} className={`mk${on ? " on" : ""}`} data-pane={pane} data-marks={r.ns.join(" ")} onClick={() => onPick(r.ns[0])}
        tabIndex={0} role="button"
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(r.ns[0]); } }}
        title={r.ns.length > 1 ? `Matches ${label}` : `Match ${label}, ${r.kind === "copied" ? "copied word for word" : "closely reworded"}`}
        style={{ "--line": c.line, "--fill": c.fill, "--glow": c.glow }}>
        {inner}
        <sup style={{ color: c.line, fontFamily: SANS, fontSize: 11, fontWeight: 700, marginLeft: 2, letterSpacing: .2 }}>{label}</sup>
      </mark>
    );
    pos = r.to;
  });
  if (pos < text.length) out.push(<span key="tail">{text.slice(pos)}</span>);

  return (
    <div style={{
      fontFamily: SERIF, fontSize: 19, lineHeight: 1.8,
      whiteSpace: "pre-wrap", wordBreak: "break-word", color: TEXT, maxWidth: "74ch",
    }}>{out}</div>
  );
}

/* ═══════════ COLUMN MAP — the essay as a vertical strip ═══════════ */
function ColumnMap({ result, activeId, onPick }) {
  const H = 300, W = 38;
  const len = result.essay.length || 1;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: "block", overflow: "visible" }}
         role="img" aria-label="Map of the essay showing where matches fall">
      <rect x="0" y="0" width={W} height={H} fill={PAPER} stroke={RULE} />
      {result.matches.map((m) => {
        const c = INKS[m.src % INKS.length];
        const y = (m.start / len) * H;
        const h = Math.max(((m.end - m.start) / len) * H, 2.5);
        const on = activeId === m.n;
        return (
          <g key={m.n} onClick={() => onPick(m.n)} style={{ cursor: "pointer" }}>
            <rect x="-3" y={y - 2} width={W + 6} height={h + 4} fill="transparent" />
            <rect x="1" y={y} width={W - 2} height={h} fill={c.line} opacity={m.kind === "copied" ? (on ? 1 : 0.78) : (on ? 0.6 : 0.36)} />
            {on && <rect x="-3" y={y - 1.5} width={W + 6} height={h + 3} fill="none" stroke={INK} strokeWidth="1.5" />}
            <title>{`Match ${m.n}, ${m.kind === "copied" ? "copied word for word" : "closely reworded"}`}</title>
          </g>
        );
      })}
    </svg>
  );
}

const markEl = (pane, n) =>
  document.querySelector(`[data-pane="${pane}"][data-marks~="${n}"]`);

/* ═══════════ APP ═══════════ */
export default function App() {
  const [kept] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(KEEP)) || {}; } catch (e) { return {}; }
  });
  const [essay, setEssay] = useState(kept.essay || "");
  const [sources, setSources] = useState(kept.sources && kept.sources.length ? kept.sources : [{ name: "", text: "" }, { name: "", text: "" }]);
  const [result, setResult] = useState(null);
  const [minW, setMinW] = useState(kept.minW || 4);
  const [ignoreQuotes, setIgnoreQuotes] = useState(kept.ignoreQuotes !== false);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [openSrc, setOpenSrc] = useState(0);
  const [note, setNote] = useState(null);
  const [thread, setThread] = useState(null);

  const pagesRef = useRef(null);
  const leafL = useRef(null);
  const leafR = useRef(null);
  const lastThread = useRef(null);
  const fileIn = useRef(null);
  const fileFor = useRef("essay");
  const noteTimer = useRef(null);

  /* a refresh by accident should not lose the texts; closing the tab clears them */
  useEffect(() => {
    const t = setTimeout(() => {
      try { sessionStorage.setItem(KEEP, JSON.stringify({ essay, sources, minW, ignoreQuotes })); } catch (e) { /* storage is off or full */ }
    }, 400);
    return () => clearTimeout(t);
  }, [essay, sources, minW, ignoreQuotes]);

  const putThread = (t) => {
    const a = lastThread.current;
    if (a === t) return;
    if (a && t && Math.abs(a.x1 - t.x1) < .5 && Math.abs(a.y1 - t.y1) < .5 &&
        Math.abs(a.x2 - t.x2) < .5 && Math.abs(a.y2 - t.y2) < .5 &&
        a.offA === t.offA && a.offB === t.offB) return;
    lastThread.current = t;
    setThread(t);
  };

  const say = (m) => {
    clearTimeout(noteTimer.current);
    setNote(m);
    noteTimer.current = setTimeout(() => setNote(null), Math.max(2400, m.length * 70));
  };
  const wc = countWords;

  const setSrc = (i, patch) => setSources((p) => p.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const addSrc = () => setSources((p) => (p.length >= MAX_READINGS ? p : [...p, { name: "", text: "" }]));
  const delSrc = (i) => setSources((p) => (p.length <= 1 ? p : p.filter((_, j) => j !== i)));

  const findMatches = () => {
    if (!essay.trim()) return say("Paste an essay first");
    const used = sources.filter((s) => s.text.trim());
    if (!used.length) return say("Paste at least one reading");
    const res = findAll(essay, used, minW, ignoreQuotes);
    setResult(res);
    window.scrollTo(0, 0);
    setActiveId(res.matches.length ? 1 : null);
    setOpenSrc(res.matches.length ? res.matches[0].src : 0);
  };

  const tryExample = () => {
    setEssay(EXAMPLE_ESSAY);
    setSources(EXAMPLE_READINGS.map((s) => ({ ...s })));
    say("Example loaded");
  };

  /* Word and PDF files can be opened or dropped in, as well as pasted */
  const takeFiles = async (files, target) => {
    if (!files.length) return;
    setBusy(true);
    const read = [], failed = [];
    for (const f of target === "essay" ? files.slice(0, 1) : files) {
      try { read.push({ name: nameFromFile(f), text: await readFile(f) }); } catch (e) { failed.push(e.message); }
    }
    setBusy(false);
    if (read.length && target === "essay") setEssay(read[0].text);
    else if (read.length) {
      setSources((p) => {
        const next = p.map((s) => ({ ...s }));
        read.forEach((r, k) => {
          /* the first file goes where it was dropped, the rest into empty or new readings */
          let at = k === 0 && typeof target === "number" ? target : next.findIndex((s) => !s.text.trim());
          if (at < 0) { if (next.length >= MAX_READINGS) return; next.push({ name: "", text: "" }); at = next.length - 1; }
          next[at] = { name: next[at].name.trim() || r.name, text: r.text };
        });
        return next;
      });
    }
    if (failed.length) say(failed[0]);
    else if (read.length) say(read.length === 1 ? "File opened" : `${read.length} files opened`);
  };
  const openFile = (target) => {
    fileFor.current = target;
    fileIn.current.multiple = target !== "essay";
    fileIn.current.click();
  };
  const drop = (target) => ({
    onDragOver: (e) => { if ([...e.dataTransfer.types].includes("Files")) { e.preventDefault(); setOver(target); } },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null); },
    onDrop: (e) => { if ([...e.dataTransfer.types].includes("Files")) { e.preventDefault(); setOver(null); takeFiles([...e.dataTransfer.files], target); } },
  });

  const pick = (n) => {
    if (!result) return;
    const m = result.matches.find((x) => x.n === n);
    if (!m) return;
    setActiveId(n);
    setOpenSrc(m.src);
  };

  const step = (d) => {
    if (!result || !result.matches.length) return;
    const next = Math.min(result.matches.length, Math.max(1, (activeId || 1) + d));
    pick(next);
  };

  /* left and right arrows step between matches */
  useEffect(() => {
    if (!result || !result.matches.length) return;
    const onKey = (e) => {
      const t = e.target;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /* scroll both leaves to the selected match */
  useEffect(() => {
    if (activeId == null) return;
    /* move each page to its mark without moving the window itself */
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => {
      [["essay", leafL.current], ["src", leafR.current]].forEach(([pane, box]) => {
        const el = markEl(pane, activeId);
        if (!el || !box) return;
        const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
        box.scrollTo({ top: Math.max(0, r.top - b.top + box.scrollTop - (box.clientHeight - r.height) / 2), behavior: calm ? "auto" : "smooth" });
      });
    }, 50);
    return () => clearTimeout(t);
  }, [activeId, openSrc]);

  /* ── the thread across the gutter ── */
  const drawThread = useCallback(() => {
    const box = pagesRef.current, L = leafL.current, R = leafR.current;
    if (!box || !L || !R || activeId == null || window.innerWidth < 1000) { putThread(null); return; }
    const a = markEl("essay", activeId);
    const b = markEl("src", activeId);
    if (!a || !b) { putThread(null); return; }
    const B = box.getBoundingClientRect();
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const pa = L.getBoundingClientRect(), pb = R.getBoundingClientRect();
    const clampY = (y, p) => Math.min(Math.max(y, p.top + 10), p.bottom - 10);
    const yaRaw = ra.top + ra.height / 2, ybRaw = rb.top + rb.height / 2;
    putThread({
      x1: pa.right - B.left, y1: clampY(yaRaw, pa) - B.top,
      x2: pb.left - B.left, y2: clampY(ybRaw, pb) - B.top,
      offA: yaRaw < pa.top + 10 ? -1 : yaRaw > pa.bottom - 10 ? 1 : 0,
      offB: ybRaw < pb.top + 10 ? -1 : ybRaw > pb.bottom - 10 ? 1 : 0,
    });
  }, [activeId]);

  useLayoutEffect(() => {
    drawThread();
    const L = leafL.current, R = leafR.current;
    const onAny = () => drawThread();
    let raf; const loop = () => { drawThread(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const stop = setTimeout(() => cancelAnimationFrame(raf), 900);
    L && L.addEventListener("scroll", onAny, { passive: true });
    R && R.addEventListener("scroll", onAny, { passive: true });
    window.addEventListener("resize", onAny);
    return () => {
      cancelAnimationFrame(raf); clearTimeout(stop);
      L && L.removeEventListener("scroll", onAny);
      R && R.removeEventListener("scroll", onAny);
      window.removeEventListener("resize", onAny);
    };
  }, [drawThread, openSrc, result]);

  const saveReport = () => {
    const pctv = (result.copied / result.total) * 100, simv = (result.similar / result.total) * 100;
    const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
    const rows = [...result.matches].sort((a, b) => b.words - a.words).map((m) =>
      `<tr><td>${m.n}</td><td>${esc(result.names[m.src])}</td><td>${m.kind === "copied" ? "Copied" : "Reworded"}</td><td>${m.words}</td><td>${esc(result.essay.slice(m.start, m.end))}</td></tr>`).join("");
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Copy report</title><style>
body{font:15px/1.75 Georgia,serif;max-width:760px;margin:48px auto;padding:0 26px;color:#1C1F1A}
h1{font-size:25px;margin:0 0 6px;font-weight:600}
.s{color:#8A9082;font-size:13px;margin-bottom:30px}
.v{border-left:3px solid ${INK};padding:4px 0 4px 18px;margin-bottom:26px}
.v b{font-size:26px;font-weight:600;color:${INK};font-variant-numeric:tabular-nums}
.v span{display:block;font-size:14px;color:#565C50;margin-top:2px}
table{width:100%;border-collapse:collapse;font-size:13px;margin-top:10px}
th,td{text-align:left;padding:9px 8px;border-bottom:1px solid #D7DBD1;vertical-align:top}
th{font:600 12px/1 Georgia,serif;color:#8A9082}
</style></head><body><h1>Essay copy report</h1>
<div class="s">The University of Sydney, ${new Date().toLocaleString()}</div>
<div class="v"><b>${pctv.toFixed(1)}%</b><span>of the essay is copied word for word from the readings</span></div>
<p>${result.copied} of ${result.total} words match the readings word for word.${result.longest ? ` The longest copied run is ${result.longest} words.` : ""} A further ${result.similar} words (${simv.toFixed(1)}%) are in sentences that follow a reading closely with some words changed.</p>
<h2 style="font-size:16px;font-weight:600">Matched passages</h2>
<table><tr><th>No.</th><th>Reading</th><th>Kind</th><th>Words</th><th>Passage</th></tr>${rows}</table>
</body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const a = document.createElement("a"); a.href = url; a.download = "essay-copy-report.html"; a.click();
    URL.revokeObjectURL(url); say("Report saved");
  };

  const share = (n) => (result && result.total ? (n / result.total) * 100 : 0);
  const pct = share(result ? result.copied : 0), sim = share(result ? result.similar : 0);
  const leaf = { background: PAPER, border: `1px solid ${RULE}`, boxShadow: "0 1px 1px rgba(34,41,31,.04), 0 14px 30px -20px rgba(34,41,31,.30)" };

  return (
    <div style={{ background: GROUND, minHeight: "100vh", fontFamily: SANS, fontSize: 15, color: TEXT }}>
      <style>{`
*{box-sizing:border-box}
body{margin:0;background:${GROUND}}
::selection{background:${RED};color:#fff}
.btn{cursor:pointer;font-family:inherit;border:none;transition:background .15s,color .15s,border-color .15s}
.btn:disabled{opacity:.32;cursor:default}
.quiet{background:transparent;border:1px solid ${RULE_2};color:${TEXT_2}}
.quiet:hover:not(:disabled){background:${PAPER};border-color:${TEXT_3}}
.onink{background:transparent;border:1px solid rgba(255,255,255,.24);color:rgba(255,255,255,.92)}
.onink:hover:not(:disabled){background:rgba(255,255,255,.11);border-color:rgba(255,255,255,.45)}
button:focus-visible,input:focus-visible,textarea:focus-visible,mark:focus-visible{outline:2px solid ${RED};outline-offset:2px}
textarea,input{font-family:inherit}
textarea:focus{outline:none}
textarea::placeholder{color:${TEXT_3}}
.leaf{overflow-y:auto;padding:34px 44px 48px}
.leaf::-webkit-scrollbar{width:10px}
.leaf::-webkit-scrollbar-thumb{background:${RULE_2}}
.leaf::-webkit-scrollbar-track{background:${GROUND_2}}
.tab{background:transparent;border:none;border-bottom:2px solid transparent;padding:15px 18px;font:500 14.500px/1 inherit;color:${TEXT_3};cursor:pointer;display:flex;align-items:center;gap:9px;white-space:nowrap;transition:color .15s,border-color .15s}
.tab:hover{color:${TEXT}}
mark.mk{background:none;color:inherit;cursor:pointer;border-radius:1px}
.mk .cp{background:var(--fill);border-bottom:2px solid var(--line);padding:1px 0;transition:background .22s ease}
.mk .rw{background:linear-gradient(rgba(252,252,250,.6),rgba(252,252,250,.6)),var(--fill);border-bottom:2px dotted var(--line);padding:1px 0;transition:background .22s ease}
.mk:hover .cp,.mk.on .cp{background:var(--glow)}
.mk:hover .rw,.mk.on .rw{background:var(--fill)}
.drop{position:relative}
.drop.over::after{content:"Drop the file here";position:absolute;inset:6px;border:2px dashed ${RED};background:rgba(252,252,250,.93);display:grid;place-items:center;font:600 15px ${SANS};color:${RED};border-radius:3px;pointer-events:none;z-index:3}
.textlink{background:transparent;border:none;padding:4px 2px;font:500 13.500px/1 ${SANS};color:${TEXT_2};cursor:pointer;display:inline-flex;align-items:center;gap:6px;border-bottom:1px solid transparent}
.textlink:hover{color:${TEXT};border-bottom-color:${RULE_2}}
.go:hover:not(:disabled){background:#CF3A1D!important}
.tip{position:relative}
.tip::after{content:attr(data-tip);position:absolute;left:50%;bottom:calc(100% + 9px);transform:translate(-50%,3px);background:${INK};color:rgba(255,255,255,.94);font:400 12px/1.5 ${SANS};padding:7px 10px;border-radius:3px;width:max-content;max-width:240px;white-space:normal;text-align:left;opacity:0;visibility:hidden;pointer-events:none;z-index:50;box-shadow:0 10px 26px -10px rgba(34,41,31,.45);transition:opacity .15s ease,transform .15s ease,visibility 0s linear .15s}
.tip::before{content:"";position:absolute;left:50%;bottom:calc(100% + 4px);transform:translateX(-50%);border:5px solid transparent;border-top-color:${INK};border-bottom:0;opacity:0;visibility:hidden;pointer-events:none;z-index:50;transition:opacity .15s ease,visibility 0s linear .15s}
.tip:hover::after,.tip:focus-visible::after{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .15s ease .3s,transform .15s ease .3s,visibility 0s linear .3s}
.tip:hover::before,.tip:focus-visible::before{opacity:1;visibility:visible;transition:opacity .15s ease .3s,visibility 0s linear .3s}
.tip-l::after{left:-4px;transform:translate(0,3px)}
.tip-l:hover::after,.tip-l:focus-visible::after{transform:translate(0,0)}
.tip-l::before{left:50%}
.tip-r::after{left:auto;right:-4px;transform:translate(0,3px)}
.tip-r:hover::after,.tip-r:focus-visible::after{transform:translate(0,0)}
.shell{width:92%;max-width:1840px;margin:0 auto;padding:0}
.setup{display:grid;grid-template-columns:1.08fr .92fr;gap:26px}
.spread{display:grid;grid-template-columns:256px 1fr;gap:40px;align-items:start}
.pages{display:grid;grid-template-columns:1.12fr .88fr;gap:58px;position:relative}
.tall{height:calc(100vh - 176px);min-height:480px}
.fill{min-height:max(440px,calc(100vh - 372px))}
@media(max-width:1280px){.spread{grid-template-columns:210px 1fr;gap:28px}.pages{gap:38px}}
@media(max-width:1000px){
.shell{width:auto;padding:0 16px}
.setup,.spread,.pages{grid-template-columns:1fr;gap:20px}
.fill{min-height:320px}
.tall{height:auto}
.leaf{max-height:54vh;padding:24px 22px 30px}
.stack{position:static!important;flex-direction:row!important;flex-wrap:wrap;gap:26px;align-items:flex-start}
.wide{display:none}
}
@media print{*{-webkit-print-color-adjust:exact;print-color-adjust:exact}.noprint{display:none!important}.leaf{max-height:none;overflow:visible}.tall{height:auto}.pages section{overflow:visible!important}.stack{position:static!important}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
`}</style>

      {/* ── masthead ── */}
      <header style={{ background: INK, color: "#fff", borderBottom: `3px solid ${RED}` }}>
        <div className="shell" style={{ paddingTop: 16, paddingBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <img src={logo} alt="The University of Sydney" width="127" height="44" style={{ display: "block" }} />
            <span style={{ width: 1, height: 38, background: "rgba(255,255,255,.26)" }} />
            <div style={{ fontFamily: DISPLAY, fontSize: 31, fontWeight: 400, letterSpacing: -0.2, lineHeight: 1 }}>
              Essay Copy Detector
            </div>
          </div>
          {result ? (
            <div className="noprint" style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
              <button className="btn onink" onClick={saveReport} style={{ padding: "11px 17px", fontSize: 14.5, fontWeight: 500, display: "flex", alignItems: "center", gap: 9, borderRadius: 3 }}>
                {I.save("rgba(255,255,255,.9)", 16)} Save report
              </button>
              <button className="btn onink" onClick={() => window.print()} style={{ padding: "11px 17px", fontSize: 14.5, fontWeight: 500, display: "flex", alignItems: "center", gap: 9, borderRadius: 3 }}>
                {I.print("rgba(255,255,255,.9)", 16)} Print
              </button>
              <button className="btn" onClick={() => { setResult(null); setActiveId(null); setThread(null); }}
                style={{ background: RED, color: "#fff", padding: "11px 17px", fontSize: 14.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 9, borderRadius: 3 }}>
                {I.back("#fff", 16)} Back to texts
              </button>
            </div>
          ) : (
            <button className="btn onink noprint" onClick={tryExample} style={{ padding: "11px 17px", fontSize: 14.5, fontWeight: 500, borderRadius: 3, display: "flex", alignItems: "center", gap: 9 }}>
              {I.book("rgba(255,255,255,.9)", 16)} Try an example
            </button>
          )}
        </div>
      </header>

      {/* ══════════ SETUP ══════════ */}
      {!result && (
        <main className="shell" style={{ paddingTop: 30, paddingBottom: 48 }}>
          <p style={{ fontFamily: SERIF, fontSize: 21.5, lineHeight: 1.55, color: TEXT_2, margin: "0 0 26px", maxWidth: "74ch" }}>
            Put the essay beside the readings it drew on. Every phrase copied word for word is marked in both, and so is any sentence that was only lightly reworded.
          </p>

          <div className="setup">
            <section className={`drop fill${over === "essay" ? " over" : ""}`} {...drop("essay")} style={{ ...leaf, display: "flex", flexDirection: "column", borderRadius: 3 }}>
              <div style={{ padding: "14px 22px 13px 26px", borderBottom: `1px solid ${RULE}`, display: "flex", alignItems: "center", gap: 18 }}>
                <span style={{ fontFamily: DISPLAY, fontSize: 23, fontWeight: 400, lineHeight: 1.1, flex: 1, whiteSpace: "nowrap" }}>The essay</span>
                <button className="textlink noprint" onClick={() => openFile("essay")}>{I.file("currentColor", 15)} <span>Open a<span className="wide"> Word or PDF</span> file</span></button>
                <span style={{ fontSize: 13.5, color: TEXT_3, minWidth: 64, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{wc(essay)} words</span>
              </div>
              <textarea value={essay} onChange={(e) => setEssay(e.target.value)}
                placeholder="Paste the essay here"
                aria-label="The essay"
                style={{ flex: 1, width: "100%", padding: "24px 30px", border: "none", resize: "none", fontFamily: SERIF, fontSize: 18.5, lineHeight: 1.75, color: TEXT, background: "transparent" }} />
            </section>

            <section style={{ display: "flex", flexDirection: "column", gap: 13 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 18, minHeight: 38 }}>
                <span style={{ fontFamily: DISPLAY, fontSize: 23, fontWeight: 400, lineHeight: 1.1, flex: 1, whiteSpace: "nowrap" }}>The readings</span>
                <button className="textlink noprint" onClick={() => openFile("readings")}>{I.file("currentColor", 15)} <span>Open<span className="wide"> Word or PDF</span> files</span></button>
                <button className="btn quiet noprint" onClick={addSrc} disabled={sources.length >= MAX_READINGS}
                  style={{ padding: "9px 14px", fontSize: 13.5, fontWeight: 500, display: "flex", alignItems: "center", gap: 7, borderRadius: 3, background: PAPER }}>
                  {I.plus(TEXT_2, 14)} Add a reading
                </button>
              </div>

              {sources.map((s, i) => (
                <div key={i} className={`drop${over === i ? " over" : ""}`} {...drop(i)} style={{ ...leaf, display: "flex", flexDirection: "column", flex: 1, minHeight: 132, borderRadius: 3, borderLeft: `4px solid ${INKS[i % INKS.length].line}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px 10px 20px", borderBottom: `1px solid ${RULE}` }}>
                    <input value={s.name} onChange={(e) => setSrc(i, { name: e.target.value })}
                      placeholder={`Reading ${i + 1}, give it a name`}
                      aria-label={`Name of reading ${i + 1}`}
                      style={{ flex: 1, border: "none", background: "transparent", fontSize: 15, fontWeight: 500, color: TEXT, padding: "5px 2px", outline: "none", minWidth: 0 }} />
                    <span style={{ fontSize: 13.5, color: TEXT_3, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{wc(s.text)} words</span>
                    {sources.length > 1 && (
                      <button className="btn noprint" onClick={() => delSrc(i)} aria-label={`Remove reading ${i + 1}`}
                        style={{ background: "transparent", padding: 4, lineHeight: 0 }}>{I.x(TEXT_3, 16)}</button>
                    )}
                  </div>
                  <textarea value={s.text} onChange={(e) => setSrc(i, { text: e.target.value })}
                    placeholder="Paste this reading here"
                    aria-label={`Text of reading ${i + 1}`}
                    style={{ flex: 1, width: "100%", padding: "16px 22px", border: "none", resize: "none", fontFamily: SERIF, fontSize: 17, lineHeight: 1.7, color: TEXT, background: "transparent" }} />
                </div>
              ))}
            </section>
          </div>

          <div style={{ marginTop: 24, display: "flex", gap: "14px 30px", flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15, color: TEXT_2 }}>
              <label htmlFor="mw">Mark runs of</label>
              <input id="mw" type="number" min="3" max="12" value={minW}
                onChange={(e) => setMinW(Math.min(12, Math.max(3, parseInt(e.target.value) || 3)))}
                style={{ width: 58, padding: "8px 8px", border: `1px solid ${RULE_2}`, fontSize: 15.5, textAlign: "center", borderRadius: 3, background: PAPER }} />
              <span>words or longer</span>
              <Hint tip="A run is a stretch of consecutive words that appears, in the same order, in one of the readings. Shorter runs are usually ordinary phrasing and are left unmarked." />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15, color: TEXT_2 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer" }}>
                <input type="checkbox" checked={ignoreQuotes} onChange={(e) => setIgnoreQuotes(e.target.checked)}
                  style={{ accentColor: RED, width: 18, height: 18 }} />
                Skip anything inside quotation marks
              </label>
              <Hint tip="Text set between quotation marks is treated as a deliberate quotation and is not counted. It still needs a citation." />
            </div>
            <button className="btn go" onClick={findMatches} disabled={busy}
              style={{ background: RED, color: "#fff", padding: "17px 36px 17px 30px", fontSize: 17, fontWeight: 600, marginLeft: "auto", borderRadius: 3, display: "flex", alignItems: "center", gap: 11 }}>
              {I.search("#fff", 19)} {busy ? "Opening the file…" : "Find matches"}
            </button>
          </div>
        </main>
      )}

      {/* ══════════ THE SPREAD ══════════ */}
      {result && (
        <main className="shell" style={{ paddingTop: 26, paddingBottom: 40 }}>
          <div className="spread">

            {/* ── apparatus margin ── */}
            <aside className="stack" style={{ position: "sticky", top: 26, display: "flex", flexDirection: "column", gap: 26 }}>
              <div>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                  <ColumnMap result={result} activeId={activeId} onPick={pick} />
                  <div>
                    <div style={{ fontFamily: DISPLAY, fontSize: 54, fontWeight: 400, lineHeight: .95, color: INK, letterSpacing: -0.5, fontVariantNumeric: "tabular-nums" }}>
                      {pct.toFixed(1)}%
                    </div>
                    <div style={{ fontSize: 15, color: INK, fontWeight: 600, marginTop: 8, lineHeight: 1.3 }}>
                      copied word for word
                    </div>
                    <div style={{ fontSize: 14, color: TEXT_2, marginTop: 8, lineHeight: 1.55 }}>
                      {result.copied} of {result.total} words
                      {result.longest > 0 && <><br />longest run {result.longest} words</>}
                    </div>
                    <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${RULE}` }}>
                      <div style={{ fontFamily: DISPLAY, fontSize: 31, lineHeight: 1, color: INK, fontVariantNumeric: "tabular-nums" }}>{sim.toFixed(1)}%</div>
                      <div style={{ fontSize: 15, color: INK, fontWeight: 600, marginTop: 6, lineHeight: 1.3 }}>closely reworded</div>
                      <div style={{ fontSize: 14, color: TEXT_2, marginTop: 4 }}>{result.similar} {result.similar === 1 ? "word" : "words"}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ flex: 1, minWidth: 190 }}>
                {result.matches.length > 0 ? (
                  <div className="noprint" style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
                    <button className="btn quiet tip tip-l" data-tip="Previous match (left arrow)" onClick={() => step(-1)} disabled={(activeId || 1) <= 1}
                      aria-label="Previous match" style={{ padding: "11px 13px", borderRadius: 3, lineHeight: 0, background: PAPER }}>
                      {I.up(TEXT_2, 17)}
                    </button>
                    <span style={{ fontSize: 15, color: TEXT, fontWeight: 500, flex: 1, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>
                      Match {activeId || 1} of {result.matches.length}
                    </span>
                    <button className="btn quiet tip tip-r" data-tip="Next match (right arrow)" onClick={() => step(1)} disabled={(activeId || 1) >= result.matches.length}
                      aria-label="Next match" style={{ padding: "11px 13px", borderRadius: 3, lineHeight: 0, background: PAPER }}>
                      {I.down(TEXT_2, 17)}
                    </button>
                  </div>
                ) : (
                  <p style={{ fontSize: 15, color: TEXT_2, lineHeight: 1.55, margin: "0 0 18px" }}>
                    Nothing in the essay matches these readings, word for word or closely reworded.
                  </p>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
                  {result.perSource.map((w, i) => w > 0 ? (
                    <button key={i} className="btn" onClick={() => setOpenSrc(i)}
                      style={{ background: "transparent", padding: 0, textAlign: "left", display: "flex", gap: 10, alignItems: "flex-start", fontFamily: "inherit" }}>
                      <span style={{ width: 3, alignSelf: "stretch", background: INKS[i % INKS.length].line, flexShrink: 0, marginTop: 2 }} />
                      <span>
                        <span style={{ display: "block", fontSize: 14.5, color: openSrc === i ? TEXT : TEXT_2, fontWeight: openSrc === i ? 600 : 400, lineHeight: 1.4 }}>
                          {result.names[i]}
                        </span>
                        <span style={{ display: "block", fontSize: 13.5, color: TEXT_3, marginTop: 2 }}>
                          {((w / result.total) * 100).toFixed(1)}% of the essay
                        </span>
                      </span>
                    </button>
                  ) : null)}
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-start", paddingTop: 10, borderTop: `1px solid ${RULE}` }}>
                    <span style={{ width: 3, alignSelf: "stretch", background: RULE_2, flexShrink: 0, marginTop: 2 }} />
                    <span>
                      <span style={{ display: "block", fontSize: 14.5, color: TEXT_2 }}>Not marked</span>
                      <span style={{ display: "block", fontSize: 13.5, color: TEXT_3, marginTop: 2 }}>{(100 - share(result.perSource.reduce((a, b) => a + b, 0))).toFixed(1)}% of the essay</span>
                    </span>
                  </div>
                </div>

                <div className="mk" style={{ "--line": INKS[0].line, "--fill": INKS[0].fill, marginTop: 20, paddingTop: 16, borderTop: `1px solid ${RULE}`, fontSize: 13.5, color: TEXT_2, lineHeight: 2, cursor: "default" }}>
                  <span className="cp" style={{ padding: "2px 7px", color: TEXT }}>Shaded</span> copied word for word<br />
                  <span className="rw" style={{ padding: "2px 7px", color: TEXT }}>Dotted</span> closely reworded
                </div>
              </div>
            </aside>

            {/* ── the two leaves ── */}
            <div className="pages tall" ref={pagesRef}>
              {thread && (
                <svg className="noprint" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 4, overflow: "visible" }} aria-hidden="true">
                  <path
                    d={`M ${thread.x1} ${thread.y1} C ${thread.x1 + (thread.x2 - thread.x1) * 0.5} ${thread.y1}, ${thread.x1 + (thread.x2 - thread.x1) * 0.5} ${thread.y2}, ${thread.x2} ${thread.y2}`}
                    fill="none" stroke={INKS[(result.matches.find((m) => m.n === activeId) || result.matches[0] || { src: 0 }).src % INKS.length].line}
                    strokeWidth="1.75" strokeLinecap="round" opacity={thread.offA || thread.offB ? 0.4 : 0.9} />
                  {[[thread.x1, thread.y1, thread.offA], [thread.x2, thread.y2, thread.offB]].map(([x, y, off], i) => (
                    <circle key={i} cx={x} cy={y} r={off ? 2.4 : 3.6}
                      fill={INKS[(result.matches.find((m) => m.n === activeId) || result.matches[0] || { src: 0 }).src % INKS.length].line}
                      opacity={off ? 0.45 : 1} />
                  ))}
                </svg>
              )}

              <section style={{ ...leaf, display: "flex", flexDirection: "column", overflow: "hidden", borderRadius: 3 }}>
                <div style={{ padding: "13px 26px 12px 44px", borderBottom: `1px solid ${RULE}`, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontFamily: DISPLAY, fontSize: 23, fontWeight: 400, lineHeight: 1.1 }}>The essay</span>
                  <span style={{ fontSize: 13.5, color: TEXT_3, fontVariantNumeric: "tabular-nums" }}>{result.total} words</span>
                </div>
                <div className="leaf" ref={leafL} style={{ flex: 1 }}>
                  <MarkedText pane="essay" text={result.essay}
                    regions={result.matches.map((m) => ({ n: m.n, from: m.start, to: m.end, src: m.src, words: m.words, kind: m.kind, parts: m.parts }))}
                    activeId={activeId} onPick={pick} />
                </div>
              </section>

              <section style={{ ...leaf, display: "flex", flexDirection: "column", overflow: "hidden", borderRadius: 3 }}>
                <div style={{ borderBottom: `1px solid ${RULE}`, display: "flex", overflowX: "auto" }}>
                  {result.names.map((nm, i) => {
                    const c = INKS[i % INKS.length];
                    const cnt = result.matches.filter((m) => m.src === i).length;
                    const on = openSrc === i;
                    return (
                      <button key={i} className="tab" onClick={() => setOpenSrc(i)}
                        style={{ borderBottomColor: on ? c.line : "transparent", color: on ? TEXT : TEXT_3, fontWeight: on ? 600 : 400 }}>
                        <span style={{ width: 9, height: 9, background: c.line, flexShrink: 0, opacity: on ? 1 : 0.55 }} />
                        {nm}
                        <span style={{ fontSize: 13, color: TEXT_3 }} title={`${cnt} matching ${cnt === 1 ? "passage" : "passages"}`}>{cnt}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="leaf" ref={leafR} style={{ flex: 1 }}>
                  <MarkedText pane="src" text={result.srcTexts[openSrc] || ""}
                    regions={result.matches.filter((m) => m.src === openSrc)
                      .map((m) => ({ n: m.n, from: m.srcStart, to: m.srcEnd, src: m.src, words: m.words, kind: m.kind, parts: m.srcParts }))}
                    activeId={activeId} onPick={pick} />
                </div>
              </section>
            </div>
          </div>
        </main>
      )}

      <footer style={{ borderTop: `1px solid ${RULE_2}`, marginTop: 10 }}>
        <div className="shell" style={{ paddingTop: 20, paddingBottom: 20, display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", fontSize: 13.5, color: TEXT_3 }}>
          <span>The University of Sydney</span>
          <span>Runs entirely in your browser. No text is uploaded or stored.</span>
        </div>
      </footer>

      <input ref={fileIn} type="file" hidden accept={ACCEPT}
        onChange={(e) => { const f = [...e.target.files]; e.target.value = ""; takeFiles(f, fileFor.current); }} />

      {note && (
        <div role="status" className="noprint" style={{ position: "fixed", bottom: 26, left: "50%", transform: "translateX(-50%)", background: INK, color: "#fff", padding: "13px 24px", fontSize: 15, zIndex: 60, borderRadius: 3, maxWidth: "min(92vw, 640px)", boxShadow: "0 10px 32px rgba(34,41,31,.35)" }}>
          {note}
        </div>
      )}
    </div>
  );
}
