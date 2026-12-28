import React from "react";

/* splits text into plain and marked pieces; spans are { s, e, cls } in order */
export function pieces(text, from, to, spans) {
  const out = []; let at = from;
  spans.forEach((x, i) => {
    if (x.e <= from || x.s >= to) return;
    if (x.s > at) out.push(text.slice(at, x.s));
    out.push(<span key={i} className={x.cls}>{text.slice(Math.max(x.s, at), Math.min(x.e, to))}</span>);
    at = x.e;
  });
  if (at < to) out.push(text.slice(at, to));
  return out;
}

/* neighbouring words of one kind share a mark that runs through the space between */
export function joinSpans(list) {
  const out = [];
  list.forEach((x) => {
    const last = out[out.length - 1];
    if (last && last.cls === x.cls && last.i === x.i - 1) { last.e = x.e; last.i = x.i; } else out.push({ ...x });
  });
  return out;
}

/* the whole essay with every passage marked and numbered */
export function MarkedEssay({ result, active, onPick, still }) {
  const { essay, passages, quotes, bodyEnd, words } = result;
  const out = []; let at = 0;
  const plain = (to) => {
    const q = quotes.filter((x) => x.s >= at && x.e <= to).map((x) => ({ s: x.s, e: x.e, cls: "m quoted" }));
    out.push(<React.Fragment key={`p${at}`}>{pieces(essay, at, to, q)}</React.Fragment>);
    at = to;
  };
  passages.forEach((p) => {
    if (p.start > at) plain(p.start);
    const spans = joinSpans(words.map((w, i) => ({ ...w, i })).filter((w) => w.n === p.n).map((w) => ({ s: w.s, e: w.e, i: w.i, cls: `m ${w.mark}` })));
    /* close the gap between copied and changed words inside one passage */
    spans.forEach((x, i) => { if (spans[i + 1] && /^\s*$/.test(essay.slice(x.e, spans[i + 1].s))) x.e = spans[i + 1].s; });
    const body = <>{pieces(essay, Math.max(p.start, at), p.end, spans)}<sup>{p.n}</sup></>;
    out.push(still ? <span key={p.key} className="passage">{body}</span> : (
      <span key={p.key} id={`passage-${p.n}`} role="button" tabIndex={0} className={`passage ${active === p.n ? "on" : ""}`}
        aria-pressed={active === p.n} onClick={() => onPick(p.n, true)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(p.n, true); } }}>{body}</span>
    ));
    at = p.end;
  });
  if (at < bodyEnd) plain(bodyEnd);
  return (
    <div className="paper essay-text">
      {out}
      {bodyEnd < essay.length && <span className="unchecked"><i>The reference list is not checked.</i>{"\n"}{essay.slice(bodyEnd)}</span>}
    </div>
  );
}

/* the essay from first word to last, squeezed into one line */
export function Ribbon({ result, active, onPick, small }) {
  const segs = [], groups = [];
  result.words.forEach((w, i) => {
    const kind = w.mark || (w.quoted ? "quoted" : "clear");
    const last = segs[segs.length - 1];
    if (last && last.kind === kind && last.n === w.n) last.len++; else segs.push({ kind, n: w.n, len: 1, i });
    const g = groups[groups.length - 1];
    if (g && g.n === w.n) g.len++; else groups.push({ n: w.n, len: 1, i });
  });
  return (
    <div className={`map ${small ? "small" : ""}`} aria-hidden="true">
      <div className="ribbon">
        {segs.map((s, k) => (
          <span key={s.i} className={`${s.kind} ${s.n && k && segs[k - 1].n && segs[k - 1].n !== s.n ? "gap" : ""} ${active && s.n === active ? "on" : ""}`} style={{ flexGrow: s.len }}
            onClick={s.n && onPick ? () => onPick(s.n) : undefined} />
        ))}
      </div>
      {!small && onPick && (
        <div className="ribbon-nums">
          {groups.map((g) => <span key={g.i} style={{ flexGrow: g.len }}>{g.n && <button tabIndex={-1} className={active === g.n ? "on" : ""} onClick={() => onPick(g.n)}>{g.n}</button>}</span>)}
        </div>
      )}
    </div>
  );
}
