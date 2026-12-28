import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyse, comparePassage } from "./lib/engine";
import { citationFor, feedbackText, initials, KIND, percent, plural, QUICK_NOTES, STARTERS, whatIsWrong, whatToDo } from "./lib/advice";
import { MarkedEssay, Ribbon, pieces } from "./Marked";
import { AllClear } from "./art";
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

export default function Results({ state, patchEssay, say, go, teacher, essay, result, prepared, readings, many, previous, following, place, onNext }) {
  const [active, setActive] = useState(result.passages.length ? 1 : null);
  const [rewriting, setRewriting] = useState(null);
  const card = useRef(), jump = useRef();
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

  /* keep the current number in view when there are many passages */
  useEffect(() => {
    const box = jump.current, el = box && box.querySelector(".on");
    if (el) box.scrollLeft = el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2;
  }, [now, passages.length]);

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
  const name = essay.name.trim() || "Unnamed student";
  const tiles = [
    ["copied", "copied", result.copied, "Copied word for word", `${plural(result.copied, "word")} of ${total.toLocaleString("en-AU")}`],
    ["similar", "similar", result.similar, "Very similar wording", plural(result.similar, "word")],
    ...(result.quoted > 0 ? [["quoted", "quote", result.quoted, "In quotation marks", noCite ? `${plural(noCite, "quotation")} without a citation` : "All have a citation"]] : []),
    ["clear", "tick", result.clear, "No match found", `in ${readings.length === 1 ? "this reading" : `these ${readings.length} readings`}`],
  ];

  return (
    <main className="results">
      <div className="band">
        <div className="wrap">
          <div className="topline">
            <button className="link onnavy" onClick={() => go(many ? "class" : "setup")}><Icon name="left" /> {many ? "Class list" : teacher ? "Edit essay and readings" : "Edit my essay and readings"}</button>
            <span className="grow" />
            {teacher && <button className="plain onnavy" onClick={copyFeedback}><Icon name="note" size={19} /> Copy feedback</button>}
            {!teacher && <button className="plain onnavy" onClick={copyEssay}><Icon name="copied" size={19} /> Copy my essay</button>}
            <button className="plain onnavy" onClick={() => window.print()}><Icon name="print" size={19} /> Print or save as PDF</button>
            {teacher && !many && <button className="plain onnavy solid" onClick={onNext}><Icon name="plus" size={19} /> Next student</button>}
          </div>
          <div className="band-title">
            <div>
              {teacher && <p className="whose"><span className="avatar">{initials(name)}</span>{name}</p>}
              <h1 id="sum">{title}</h1>
              <p className="band-sub">{plural(total, "word")}, compared with {readings.length === 1 ? readings[0].name : `${readings.length} readings`}.</p>
            </div>
            {many && (
              <nav className="students" aria-label="Other students">
                <button disabled={!previous} onClick={() => go("result", previous.e.id)} aria-label={previous ? `Previous student, ${previous.name}` : "Previous student"}><Icon name="chevl" /></button>
                <span>Student <b>{place[0]}</b> of {place[1]}</span>
                <button disabled={!following} onClick={() => go("result", following.e.id)} aria-label={following ? `Next student, ${following.name}` : "Next student"}><Icon name="chev" /></button>
              </nav>
            )}
          </div>
        </div>
      </div>

      <div className="wrap lift">
        <section className={`summary ${passages.length ? "" : "is-clear"}`} aria-label="Summary">
          {passages.length > 0 && (
            <div className="where">
              <h2>Where they are in the essay</h2>
              <Ribbon result={result} active={now} onPick={(n) => pick(n)} />
              <div className="ends" aria-hidden="true"><span>Start</span><span>End</span></div>
            </div>
          )}
          {!passages.length && (
            <div className="clear">
              <AllClear />
              <p><Icon name="bulb" /> <span>{teacher ? "The wording is different from the readings. Ideas taken from them still need a citation." : "Your wording is different from the readings. Remember that every idea from a reading still needs a citation."}</span></p>
            </div>
          )}
          <ul className="figures">
            {tiles.map(([k, icon, n, label, small]) => (
              <li key={k} className={`f-${k}`}>
                <span className="tile-ic"><Icon name={icon} size={22} /></span>
                <b>{percent(n, total)}</b>
                <span className="tile-name">{label}</span>
                <small>{small}</small>
                <i className="meter" style={{ width: `${total ? (n / total) * 100 : 0}%` }} />
              </li>
            ))}
          </ul>
          <div className="sources">
            <span>Compared with</span>
            {readings.map((r, i) => {
              const hits = passages.filter((p) => p.si === i);
              return hits.length
                ? <button key={r.id} className="src hit" onClick={() => pick(hits[0].n)} title="Go to the first passage from this reading"><Icon name="book" size={17} /> {r.name} <em>{plural(hits.length, "passage")}</em></button>
                : <span key={r.id} className="src"><Icon name="book" size={17} /> {r.name} <em>no match</em></span>;
            })}
          </div>
          {moved && (
            <p className="progress"><Icon name="tick" /> When you started: {percent(first.copied, first.total)} copied and {percent(first.similar, first.total)} very similar.</p>
          )}
        </section>

        <div className={`desk ${passage ? "" : "alone"}`}>
          <section className="sheet-of-paper" aria-label={teacher ? "The essay" : "Your essay"}>
            <header className="paper-head">
              <span><Icon name="essay" size={19} /> {teacher ? "The essay" : "Your essay"}</span>
              {passages.length > 0 && (
                <ul className="legend" aria-hidden="true">
                  <li><i className="m copied">Copied</i></li><li><i className="m similar">Very similar</i></li>{result.quoted > 0 && <li><i className="m quoted">Quoted</i></li>}
                </ul>
              )}
            </header>
            <MarkedEssay result={result} active={now} onPick={pick} />
          </section>

          {passage && (
            <aside className="card" ref={card} aria-label="The selected passage">
              <div className="pager">
                <button onClick={() => pick(now - 1)} disabled={now <= 1}><Icon name="left" /> Back</button>
                <span aria-live="polite">Passage <b>{now}</b> of {passages.length}</span>
                <button onClick={() => pick(now + 1)} disabled={now >= passages.length}>Next <Icon name="right" /></button>
              </div>
              {passages.length > 1 && (
                <div className="jumpbar">
                  <ol className="jump" ref={jump} aria-label="Go to a passage">
                    {passages.map((p) => (
                      <li key={p.key}><button className={`${p.kind} ${p.n === now ? "on" : ""}`} aria-label={`Passage ${p.n}, ${KIND[p.kind].name.toLowerCase()}`} aria-current={p.n === now ? "true" : undefined} onClick={() => pick(p.n)}>{p.n}</button></li>
                    ))}
                  </ol>
                  <span className="keys" aria-hidden="true"><kbd>←</kbd><kbd>→</kbd> keys work too</span>
                </div>
              )}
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
          <p className="leftout"><Icon name="hide" size={18} /> {plural(result.ignored.length, "passage")} left out. <button className="link" onClick={() => patchEssay(essay.id, { ignored: [] })}>Bring back</button></p>
        )}

        {teacher && (
          <section className="overall">
            <label htmlFor="overall"><span className="label-ic"><Icon name="note" /></span> Your overall comment</label>
            <textarea id="overall" value={essay.overall} onChange={(e) => patchEssay(essay.id, { overall: e.target.value })} placeholder="This appears at the top of the printed report and the copied feedback." />
          </section>
        )}
      </div>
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
  const advice = (
      <div className="advice">
      <p><span className="adv-ic wrong"><Icon name="alert" size={18} /></span><span><b>What is wrong</b>{whatIsWrong(p)}</span></p>
      <p><span className="adv-ic"><Icon name="bulb" size={18} /></span><span><b>What to do</b>{whatToDo(p)}</span></p>
    </div>
  );
  return (
    <>
      <header className={`kind k-${p.kind}`}>
        <span className="kind-ic"><Icon name={KIND[p.kind].icon} size={24} /></span>
        <div>
          <h2>{KIND[p.kind].name}</h2>
          <p className="tags">
            <span><Icon name="book" size={15} /> {reading.name}</span>
            <span className={p.cited ? "yes" : "no"}><Icon name={p.cited ? "check" : "x"} size={14} /> {p.cited ? "Has a citation" : "No citation"}</span>
          </p>
        </div>
      </header>

      <div className={`pair ${p.kind}`}>
        <figure>
          <figcaption><Icon name="essay" size={17} /> {teacher ? "In the essay" : "In your essay"}</figcaption>
          <p className="paper">{pieces(result.essay, p.start, p.end, tight(cmp.left, result.essay))}</p>
        </figure>
        <span className="join" aria-hidden="true"><i>{p.kind === "copied" ? "=" : "≈"}</i></span>
        <figure>
          <figcaption><Icon name="book" size={17} /> In {reading.name}</figcaption>
          <p className={`paper from ${full ? "full" : ""}`} ref={fullBox} tabIndex={full ? 0 : undefined}>
            {full ? pieces(reading.text, 0, reading.text.length, tight(cmp.right, reading.text))
              : pieces(reading.text, p.srcView[0], p.srcView[1], tight(cmp.right, reading.text))}
          </p>
        </figure>
        <button className="link small" onClick={() => setFull(!full)} aria-expanded={full}><Icon name={full ? "hide" : "eye"} size={18} /> {full ? "Show only this part" : "Show the whole reading"}</button>
      </div>

      {cmp.changes.length > 0 && (
        <div className="changes">
          <h3>Words that were changed</h3>
          <ul>{cmp.changes.slice(0, 10).map(([a, b]) => <li key={a + b}><span>{a}</span><Icon name="right" size={14} /><b>{b}</b></li>)}</ul>
        </div>
      )}

      {!teacher && advice}
      {teacher ? (
        <div className="note">
          <label htmlFor="note"><span className="label-ic"><Icon name="note" size={18} /></span> Your note to the student</label>
          <textarea id="note" value={note} onChange={(e) => onNote(e.target.value)} placeholder="Leave empty to use the advice above." />
          <div className="chips">
            {QUICK_NOTES.map((q) => <button key={q} onClick={() => onNote(note.includes(q) ? note : `${note.trim()} ${q}`.trim())}><Icon name="plus" size={15} /> {q}</button>)}
          </div>
          <p className="else">If you leave the note empty, the student gets this advice:</p>
          {advice}
        </div>
      ) : null}
      <div className="actions">
        {!teacher && (
          <div className="do">
            <button className="act" onClick={() => onRewrite("")}><Icon name="pencil" /> Rewrite this</button>
            {p.kind === "copied" && p.similar === 0 && <button className="plain" onClick={() => onRewrite(quoteIt())}><Icon name="quote" /> Use quotation marks</button>}
          </div>
        )}
        <button className="link small quiet" onClick={onLeaveOut}><Icon name="x" size={17} /> This is not a problem. Leave it out.</button>
      </div>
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
      <header className="kind k-write">
        <span className="kind-ic"><Icon name={quoting ? "quote" : "pencil"} size={24} /></span>
        <div><h2>{quoting ? "Use quotation marks" : "Write it in your own words"}</h2><p className="tags"><span><Icon name="book" size={15} /> {reading.name}</span></p></div>
      </header>
      {!quoting && (
        <div className={`cover ${peek ? "open" : ""}`}>
          {peek ? <p className="paper">{reading.text.slice(...p.srcView)}</p>
            : <p><span className="cover-ic"><Icon name="hide" /></span><span>The reading is hidden. Remember the idea, then write it as if you were explaining it to a friend.</span></p>}
          <button className="link small" onClick={() => setPeek(!peek)}><Icon name={peek ? "hide" : "eye"} size={18} /> {peek ? "Hide the reading again" : "Look at the reading"}</button>
        </div>
      )}
      <label htmlFor="new">Your new sentence</label>
      <textarea id="new" ref={box} className="paper" value={text} onChange={(e) => setText(e.target.value)} />
      <p className={`live ${verdict ? (verdict.ok ? "ok" : "not") : ""}`} aria-live="polite">
        {verdict ? <><Icon name={verdict.ok ? "tick" : "alert"} size={19} /> <span>{verdict.t}</span></> : <><Icon name="search" size={18} /> <span>It is checked as you type.</span></>}
      </p>
      {!quoting && (
        <div className="chips">
          <span>Ways to begin</span>
          {STARTERS.map((f) => { const s = f(cite); return <button key={s} onClick={() => begin(f)}>{s.trim()}…</button>; })}
        </div>
      )}
      <details className="before"><summary><Icon name="chev" size={16} /> What I wrote before</summary><p className="paper">{old}</p></details>
      <div className="actions">
        <div className="do">
          <button className="act" disabled={!text.trim()} onClick={() => onSave(text)}><Icon name="check" /> Save this</button>
          <button className="plain" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
