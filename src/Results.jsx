import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyse, comparePassage } from "./lib/engine";
import { citationFor, feedbackText, KIND, percent, plural, QUICK_NOTES, STARTERS, whatIsWrong, whatToDo } from "./lib/advice";
import { MarkedEssay, Ribbon, pieces } from "./Marked";
import Icon from "./icons";

const narrow = () => window.matchMedia("(max-width: 940px)").matches;
const calm = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {
    const t = document.createElement("textarea");
    t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select();
    const ok = document.execCommand("copy"); t.remove(); return ok;
  }
}

/* neighbouring words of one kind share a mark; each changed word keeps its own */
export const tight = (list, text) => {
  const out = [];
  list.forEach((w) => {
    const last = out[out.length - 1], cls = `w ${w.how}`;
    if (last && last.cls === cls && w.how !== "changed" && /^\s*$/.test(text.slice(last.e, w.s))) last.e = w.e;
    else out.push({ s: w.s, e: w.e, cls });
  });
  return out;
};

export default function Results({ state, patchEssay, say, go, teacher, essay, result, prepared, readings, many, following, onNext }) {
  const [active, setActive] = useState(result.passages.length ? 1 : null);
  const [rewriting, setRewriting] = useState(null);
  const card = useRef();
  const { passages, total } = result;
  const now = active ? Math.min(active, passages.length) : null;
  const passage = passages.find((p) => p.n === now) || null;

  const pick = useCallback((n, fromText) => {
    setActive(n); setRewriting(null);
    const el = narrow() ? (fromText ? card.current : null) : document.getElementById(`passage-${n}`);
    if (el && !(fromText && !narrow())) el.scrollIntoView({ behavior: calm(), block: narrow() ? "start" : "center" });
  }, []);

  /* arrow keys, for people who like them */
  useEffect(() => {
    const key = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !now || rewriting !== null) return;
      if (e.key === "ArrowRight" && now < passages.length) { e.preventDefault(); pick(now + 1); }
      if (e.key === "ArrowLeft" && now > 1) { e.preventDefault(); pick(now - 1); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const rewrite = (text) => {
    setRewriting(text);
    if (narrow()) card.current.scrollIntoView({ behavior: calm(), block: "start" });
  };
  const leaveOut = () => {
    const before = essay.ignored;
    patchEssay(essay.id, { ignored: [...before, passage.key] });
    setActive(Math.max(1, Math.min(now, passages.length - 1)));
    say("Passage left out of the results.", () => patchEssay(essay.id, { ignored: before }));
  };

  const save = (text) => {
    const [a, b] = passage.sentence; const before = essay.text;
    patchEssay(essay.id, { text: before.slice(0, a) + text.trim() + before.slice(b) });
    setRewriting(null);
    setActive(Math.max(1, Math.min(now, passages.length)));
    say("Your essay has been updated and checked again.", () => patchEssay(essay.id, { text: before }));
  };

  const copyFeedback = async () => say(await copyText(feedbackText({ name: essay.name, result, readings, notes: essay.notes, overall: essay.overall }))
    ? "Feedback copied. Paste it into an email or Canvas." : "Your browser blocked copying. Use Print instead.");
  const copyEssay = async () => say(await copyText(essay.text)
    ? "Essay copied. Paste it into your Word document." : "Your browser blocked copying. Select the essay text and copy it by hand.");

  const title = passages.length ? `${plural(passages.length, "passage")} to look at` : "No copied or very similar wording found";
  const noCite = result.quotes.filter((q) => !q.cited).length;
  const first = essay.first;
  const moved = !teacher && first && (first.copied !== result.copied || first.similar !== result.similar);

  return (
    <main className="wrap results">
      <div className="topline">
        <button className="link" onClick={() => go(many ? "class" : "setup")}><Icon name="left" /> {many ? "Class list" : teacher ? "Essay and readings" : "My essay and readings"}</button>
        <span className="grow" />
        {teacher && <button className="plain" onClick={copyFeedback}><Icon name="note" size={19} /> Copy feedback</button>}
        {!teacher && <button className="plain" onClick={copyEssay}><Icon name="copied" size={19} /> Copy my essay</button>}
        <button className="plain" onClick={() => window.print()}><Icon name="print" size={19} /> Print or save as PDF</button>
        {teacher && !many && <button className="plain strong" onClick={onNext}><Icon name="plus" size={19} /> Next student</button>}
        {following && <button className="plain strong" onClick={() => go("result", following.e.id)}>Next: {following.name} <Icon name="right" size={19} /></button>}
      </div>

      <section className="summary" aria-labelledby="sum">
        {teacher && <p className="whose">{essay.name || "Unnamed student"}</p>}
        <h1 id="sum">{title}</h1>
        <Ribbon result={result} active={now} onPick={(n) => pick(n)} />
        <div className="ends" aria-hidden="true"><span>Start of the essay</span><span>End</span></div>
        <ul className="figures">
          <li className="f-copied"><b>{percent(result.copied, total)}</b><span><Icon name="copied" size={18} /> Copied word for word</span><small>{plural(result.copied, "word")} of {total.toLocaleString("en-AU")}</small></li>
          <li className="f-similar"><b>{percent(result.similar, total)}</b><span><Icon name="similar" size={18} /> Very similar wording</span><small>{plural(result.similar, "word")}</small></li>
          {result.quoted > 0 && <li className="f-quoted"><b>{percent(result.quoted, total)}</b><span><Icon name="quote" size={18} /> In quotation marks</span><small>{noCite ? `${plural(noCite, "quotation")} without a citation` : "All have a citation"}</small></li>}
          <li className="f-clear"><b>{percent(result.clear, total)}</b><span><Icon name="tick" size={18} /> No match found</span><small>in {readings.length === 1 ? "this reading" : `these ${readings.length} readings`}</small></li>
        </ul>
        {!passages.length && (
          <p className="remind"><Icon name="bulb" /> {teacher ? "The wording is different, but ideas taken from the readings still need a citation." : "Your wording is different from the readings. Remember that every idea from a reading still needs a citation."}</p>
        )}
        {moved && (
          <p className="progress"><Icon name="tick" /> When you started: {percent(first.copied, first.total)} copied and {percent(first.similar, first.total)} very similar.</p>
        )}
      </section>

      <div className={`desk ${passage ? "" : "alone"}`}>
        <section className="sheet-of-paper" aria-label={teacher ? "The essay" : "Your essay"}>
          <MarkedEssay result={result} active={now} onPick={pick} />
        </section>

        {passage && (
          <aside className="card" ref={card} aria-label="The selected passage">
            <div className="pager">
              <button onClick={() => pick(now - 1)} disabled={now <= 1}><Icon name="left" /> Back</button>
              <span aria-live="polite">Passage <b>{now}</b> of {passages.length}</span>
              <button onClick={() => pick(now + 1)} disabled={now >= passages.length}>Next <Icon name="right" /></button>
            </div>
            <div className="inside" key={`${passage.key}-${rewriting === null}`}>
              {rewriting !== null
                ? <Rewrite passage={passage} result={result} reading={readings[passage.si]} prepared={prepared} state={state} start={rewriting} onSave={save} onCancel={() => setRewriting(null)} />
                : <Passage passage={passage} result={result} reading={readings[passage.si]} prepared={prepared} teacher={teacher}
                    note={essay.notes[passage.key] || ""} onNote={(t) => patchEssay(essay.id, (e) => ({ notes: { ...e.notes, [passage.key]: t } }))}
                    onRewrite={rewrite} onLeaveOut={leaveOut} />}
            </div>
          </aside>
        )}
      </div>

      {result.ignored.length > 0 && (
        <p className="leftout">{plural(result.ignored.length, "passage")} left out. <button className="link" onClick={() => patchEssay(essay.id, { ignored: [] })}>Bring back</button></p>
      )}

      {teacher && (
        <section className="overall">
          <label htmlFor="overall"><Icon name="note" /> Your overall comment</label>
          <textarea id="overall" value={essay.overall} onChange={(e) => patchEssay(essay.id, { overall: e.target.value })} placeholder="This appears at the top of the printed report and the copied feedback." />
        </section>
      )}
    </main>
  );
}

/* ── one passage beside the reading it came from ── */
function Passage({ passage: p, result, reading, prepared, teacher, note, onNote, onRewrite, onLeaveOut }) {
  const [full, setFull] = useState(false);
  const cmp = useMemo(() => comparePassage(result, p, prepared), [result, p, prepared]);
  const fullBox = useRef();
  useEffect(() => {
    if (!full) return;
    const box = fullBox.current, m = box.querySelector(".w");
    if (m) box.scrollTop = m.offsetTop - box.offsetTop - 60;
  }, [full]);
  const cite = citationFor(reading.name);
  const quoteIt = () => {
    const [a, b] = p.sentence; const s = result.essay;
    const inner = s.slice(p.start, p.end).replace(/[.,;:!?]+$/, ""), tail = s.slice(p.start, p.end).slice(inner.length);
    return `${s.slice(a, p.start)}“${inner}”${p.cited ? "" : ` ${cite.brackets}`}${tail}${s.slice(p.end, b)}`;
  };
  return (
    <>
      <h2 className={`kind t-${p.kind}`}><Icon name={KIND[p.kind].icon} size={22} /> {KIND[p.kind].name}</h2>

      <div className="pair">
        <h3>{teacher ? "In the essay" : "In your essay"}</h3>
        <p className="paper">{pieces(result.essay, p.start, p.end, tight(cmp.left, result.essay))}</p>
        <h3>In {reading.name}</h3>
        <p className={`paper from ${full ? "full" : ""}`} ref={fullBox} tabIndex={full ? 0 : undefined}>
          {full ? pieces(reading.text, 0, reading.text.length, tight(cmp.right, reading.text))
            : pieces(reading.text, p.srcView[0], p.srcView[1], tight(cmp.right, reading.text))}
        </p>
        <button className="link small" onClick={() => setFull(!full)} aria-expanded={full}><Icon name={full ? "hide" : "book"} size={18} /> {full ? "Show only this part" : "Show the whole reading"}</button>
      </div>

      {cmp.changes.length > 0 && (
        <div className="changes">
          <h3>Words that were changed</h3>
          <ul>{cmp.changes.slice(0, 10).map(([a, b]) => <li key={a + b}><span>{a}</span><Icon name="right" size={15} /><span>{b}</span></li>)}</ul>
        </div>
      )}

      <div className="advice">
        <p><b>{whatIsWrong(p)}</b></p>
        <p>{whatToDo(p)}</p>
      </div>

      {teacher ? (
        <div className="note">
          <label htmlFor="note"><Icon name="note" size={19} /> Your note to the student</label>
          <textarea id="note" value={note} onChange={(e) => onNote(e.target.value)} placeholder="Leave empty to use the advice above." />
          <div className="chips">
            {QUICK_NOTES.map((q) => <button key={q} onClick={() => onNote(note.includes(q) ? note : `${note.trim()} ${q}`.trim())}><Icon name="plus" size={15} /> {q}</button>)}
          </div>
        </div>
      ) : (
        <div className="do">
          <button className="act" onClick={() => onRewrite("")}><Icon name="pencil" /> Rewrite this</button>
          {p.kind === "copied" && p.similar === 0 && <button className="plain" onClick={() => onRewrite(quoteIt())}><Icon name="quote" /> Use quotation marks</button>}
        </div>
      )}
      <button className="link small quiet" onClick={onLeaveOut}><Icon name="x" size={17} /> This is not a problem. Leave it out.</button>
    </>
  );
}

/* ── read, cover, write, compare ── */
function Rewrite({ passage: p, result, reading, prepared, state, start, onSave, onCancel }) {
  const [text, setText] = useState(start);
  const [peek, setPeek] = useState(false);
  const box = useRef();
  const quoting = start !== "";
  const cite = citationFor(reading.name);
  const old = result.essay.slice(...p.sentence);
  useEffect(() => { box.current.focus({ preventScroll: true }); }, []);

  const [calmText, setCalm] = useState(text);
  useEffect(() => { const t = setTimeout(() => setCalm(text), 350); return () => clearTimeout(t); }, [text]);
  const verdict = useMemo(() => {
    if (calmText.trim().split(/\s+/).length < 5) return null;
    const r = analyse(calmText, prepared, { level: state.level, skipQuotes: state.skipQuotes });
    const cited = /\((?:[^()]*\b(?:1[89]|20)\d{2}|[^()]*n\.d\.)/.test(calmText);
    if (r.copied) return { ok: false, t: `Still copied: ${plural(r.longest || r.copied, "word")} in a row match a reading.` };
    if (r.similar) return { ok: false, t: "Still very similar to the reading. Try a different sentence structure." };
    if (/\(author, year\)|author \(year\)/i.test(calmText)) return { ok: false, t: "Now replace “author” and “year” with the real name and date." };
    if (!cited) return { ok: false, t: "The wording is different now. Add a citation to show whose idea it is." };
    return { ok: true, t: r.quoted ? "Good. The exact words are in quotation marks, with a citation." : "Good. No copied or very similar wording, and there is a citation." };
  }, [calmText, prepared, state.level, state.skipQuotes]);

  const begin = (f) => {
    const s = f(cite); const lead = s[0].toUpperCase() + s.slice(1);
    setText((t) => (t.trim() ? lead + t.trim()[0].toLowerCase() + t.trim().slice(1) : lead));
    box.current.focus();
  };

  return (
    <div className="rewrite">
      <h2 className="kind"><Icon name="pencil" size={22} /> {quoting ? "Use quotation marks" : "Rewrite this in your own words"}</h2>
      {!quoting && (
        <div className={`cover ${peek ? "open" : ""}`}>
          {peek ? <p className="paper">{reading.text.slice(...p.srcView)}</p>
            : <p><Icon name="hide" /> <span>The reading is hidden. Remember the idea, then write it as if you were explaining it to a friend.</span></p>}
          <button className="link small" onClick={() => setPeek(!peek)}><Icon name={peek ? "hide" : "eye"} size={18} /> {peek ? "Hide the reading again" : "Look at the reading"}</button>
        </div>
      )}
      <label htmlFor="new">Your new sentence</label>
      <textarea id="new" ref={box} className="paper" value={text} onChange={(e) => setText(e.target.value)} />
      <p className={`live ${verdict ? (verdict.ok ? "ok" : "not") : ""}`} aria-live="polite">
        {verdict ? <><Icon name={verdict.ok ? "tick" : "alert"} size={19} /> {verdict.t}</> : "It is checked as you type."}
      </p>
      {!quoting && (
        <div className="chips">
          <span>Ways to begin</span>
          {STARTERS.map((f) => { const s = f(cite); return <button key={s} onClick={() => begin(f)}>{s.trim()}…</button>; })}
        </div>
      )}
      <details className="before"><summary>What I wrote before</summary><p className="paper">{old}</p></details>
      <div className="do">
        <button className="act" disabled={!text.trim()} onClick={() => onSave(text)}><Icon name="check" /> Save this</button>
        <button className="plain" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
