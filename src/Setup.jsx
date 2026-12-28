import React, { useRef, useState } from "react";
import { countWords, LEVELS } from "./lib/engine";
import { ACCEPT, nameFromFile, readFile } from "./lib/files";
import { plural } from "./lib/advice";
import Icon, { Picture } from "./icons";
import { blankEssay, blankReading } from "./lib/blank";

const LEVEL_TEXT = {
  strict: ["Strict", `Marks ${LEVELS.strict.run} or more words in a row. Good for short answers.`],
  normal: ["Normal", `Marks ${LEVELS.normal.run} or more words in a row. Best for most essays.`],
  relaxed: ["Relaxed", `Marks ${LEVELS.relaxed.run} or more words in a row. Shows only the clearest cases.`],
};

/* a panel you can also drop a file onto */
function Drop({ onFiles, className, children, ...rest }) {
  const [over, setOver] = useState(false);
  const isFile = (e) => [...e.dataTransfer.types].includes("Files");
  return (
    <div className={`${className} ${over ? "over" : ""}`} {...rest}
      onDragOver={(e) => { if (isFile(e)) { e.preventDefault(); setOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); }}
      onDrop={(e) => { if (isFile(e)) { e.preventDefault(); setOver(false); onFiles([...e.dataTransfer.files]); } }}>
      {children}
    </div>
  );
}

function FileButton({ onFiles, multiple, children, className = "plain" }) {
  const input = useRef();
  return (
    <>
      <button type="button" className={className} onClick={() => input.current.click()}><Icon name="upload" size={19} /> {children}</button>
      <input ref={input} type="file" hidden accept={ACCEPT} multiple={multiple}
        onChange={(e) => { const f = [...e.target.files]; e.target.value = ""; if (f.length) onFiles(f); }} />
    </>
  );
}

const Count = ({ text }) => { const n = countWords(text); return n ? <span className="count">{plural(n, "word")}</span> : null; };
const Problem = ({ children }) => (children ? <p className="problem" role="alert"><Icon name="alert" size={19} /> <span>{children}</span></p> : null);

export default function Setup({ state, patch, patchEssay, say, teacher, used, written, busy, onCheck, onExample }) {
  const { essays, readings, level, skipQuotes, role } = state;
  const [loading, setLoading] = useState(null);
  const [problem, setProblem] = useState({});
  const [opened, setOpened] = useState(null);
  const essayBox = useRef(), readingBox = useRef();
  const shown = teacher ? essays : essays.slice(0, 1);
  const list = teacher && essays.length > 1;

  const load = async (files, where, put) => {
    setLoading(where); setProblem((p) => ({ ...p, [where]: null }));
    const done = [], failed = [];
    for (const f of files) {
      try { done.push({ name: nameFromFile(f), text: await readFile(f) }); } catch (e) { failed.push(e.message); }
    }
    setLoading(null);
    if (done.length) put(done);
    if (failed.length) setProblem((p) => ({ ...p, [where]: failed.join(" ") }));
  };

  const addEssays = (files) => load(teacher ? files : files.slice(0, 1), "essay", (done) => {
    if (!teacher) {
      const before = essays;
      patchEssay(essays[0].id, { text: done[0].text, ignored: [], first: null });
      if (essays[0].text.trim()) say("Your essay has been replaced.", () => patch({ essays: before }));
      return;
    }
    patch((s) => ({ essays: [...s.essays.filter((e) => e.text.trim() || e.name.trim()), ...done.map((d) => ({ ...blankEssay(), ...d }))] }));
  });
  const addReadings = (files) => load(files, "reading", (done) =>
    patch((s) => ({ readings: [...s.readings.filter((r) => r.text.trim() || r.name.trim()), ...done.map((d) => ({ ...blankReading(), ...d }))] })));
  const setReading = (id, p) => patch((s) => ({ readings: s.readings.map((r) => (r.id === id ? { ...r, ...p } : r)) }));

  const remove = (key, item, blank, word) => {
    const before = state[key];
    patch((s) => { const left = s[key].filter((x) => x.id !== item.id); return { [key]: left.length ? left : [blank()] }; });
    if (item.text.trim()) say(`${word} removed.`, () => patch({ [key]: before }));
  };

  const submit = () => {
    const p = {
      essay: written.length ? null : `Add ${teacher ? "an essay" : "your essay"} first. Paste the text or choose a file.`,
      reading: used.length ? null : "Add at least one reading, so there is something to compare with.",
    };
    setProblem(p);
    if (p.essay || p.reading) {
      const at = (p.essay ? essayBox : readingBox).current;
      at.scrollIntoView({ behavior: "smooth", block: "center" });
      const field = at.querySelector("textarea"); if (field) field.focus({ preventScroll: true });
      return;
    }
    onCheck();
  };

  return (
    <main className="wrap setup">
      <section className="intro">
        <div>
          <h1>{teacher ? "Compare student essays with their readings" : "Is your essay too close to your readings?"}</h1>
          <p className="lead">
            {teacher
              ? "See what was copied, what was only slightly changed, and which reading it came from. Then add your notes and print a report."
              : "See the sentences you copied, and the ones you changed only a little. Then get help to write them in your own words."}
          </p>
          <div className="who">
            <div className="switch" role="radiogroup" aria-label="Who is using this page">
              {[["student", "person", "I am a student"], ["teacher", "people", "I am a teacher"]].map(([r, icon, label]) => (
                <button key={r} role="radio" aria-checked={role === r} onClick={() => patch({ role: r })}><Icon name={icon} /> {label}</button>
              ))}
            </div>
            <button className="link" onClick={onExample}><Icon name="play" /> See an example</button>
          </div>
        </div>
        <Picture />
      </section>

      <div className="steps">
        {/* ── step 1 ── */}
        <section ref={essayBox} aria-labelledby="s1">
          <h2 id="s1"><span className="num">1</span> {teacher ? "Add the essays" : "Add your essay"}</h2>
          <Drop className="panel" onFiles={addEssays}>
            {!list && shown.map((e) => (
              <React.Fragment key={e.id}>
                {teacher && (
                  <div className="row head">
                    <Icon name="person" />
                    <input value={e.name} onChange={(x) => patchEssay(e.id, { name: x.target.value })} placeholder="Student’s name (optional)" aria-label="Student’s name" />
                  </div>
                )}
                <textarea className="paper big" value={e.text} aria-label={teacher ? "Essay text" : "Your essay"} placeholder={teacher ? "Paste one essay here" : "Paste your essay here"}
                  onChange={(x) => { patchEssay(e.id, { text: x.target.value }); if (problem.essay) setProblem((p) => ({ ...p, essay: null })); }} />
              </React.Fragment>
            ))}
            {list && (
              <ul className="stack">
                {shown.map((e, i) => {
                  const on = opened === e.id || !e.text.trim();
                  return (
                    <li key={e.id} className={on ? "on" : ""}>
                      <div className="row">
                        <Icon name="essay" />
                        <input value={e.name} onChange={(x) => patchEssay(e.id, { name: x.target.value })} placeholder={`Student ${i + 1}`} aria-label={`Name of student ${i + 1}`} />
                        <Count text={e.text} />
                        <button className="mini" onClick={() => setOpened(on ? null : e.id)}>{on ? "Close" : "Open"}</button>
                        <button className="mini square" aria-label={`Remove ${e.name || `student ${i + 1}`}`} onClick={() => remove("essays", e, blankEssay, "Essay")}><Icon name="x" size={17} /></button>
                      </div>
                      {on && <textarea className="paper" value={e.text} aria-label={`Essay ${i + 1}`} placeholder="Paste the essay here" onFocus={() => setOpened(e.id)} onChange={(x) => patchEssay(e.id, { text: x.target.value })} />}
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="row end">
              <FileButton onFiles={addEssays} multiple={teacher}>{loading === "essay" ? "Opening…" : teacher ? "Choose files" : "Choose a file"}</FileButton>
              <span className="hint">{teacher ? "Word or PDF. You can pick a whole class at once." : "Word or PDF"}</span>
              <span className="grow" />
              {teacher && written.length > 0 && written.length === essays.length
                ? <button className="plain" onClick={() => patch((s) => ({ essays: [...s.essays, blankEssay()] }))}><Icon name="plus" size={19} /> Paste another</button>
                : !list && <Count text={shown[0].text} />}
            </div>
          </Drop>
          <Problem>{problem.essay}</Problem>
        </section>

        {/* ── step 2 ── */}
        <section ref={readingBox} aria-labelledby="s2">
          <h2 id="s2"><span className="num">2</span> {teacher ? "Add the readings they used" : "Add the readings you used"}</h2>
          <Drop className="panel" onFiles={addReadings}>
            <ul className="stack">
              {readings.map((r, i) => (
                <li key={r.id}>
                  <div className="row">
                    <Icon name="book" />
                    <input value={r.name} onChange={(e) => setReading(r.id, { name: e.target.value })} placeholder="Author and year, for example Chen (2021)" aria-label={`Author and year of reading ${i + 1}`} />
                    <Count text={r.text} />
                    {(readings.length > 1 || r.text) && (
                      <button className="mini square" aria-label={`Remove ${r.name || `reading ${i + 1}`}`} onClick={() => remove("readings", r, blankReading, "Reading")}><Icon name="x" size={17} /></button>
                    )}
                  </div>
                  <textarea className={`paper ${readings.length === 1 ? "tall" : ""}`} value={r.text} aria-label={`Text of reading ${i + 1}`} placeholder="Paste this reading here"
                    onChange={(e) => { setReading(r.id, { text: e.target.value }); if (problem.reading) setProblem((p) => ({ ...p, reading: null })); }} />
                </li>
              ))}
            </ul>
            <div className="row end">
              <FileButton onFiles={addReadings} multiple>{loading === "reading" ? "Opening…" : "Choose files"}</FileButton>
              <span className="hint">Word or PDF</span>
              <span className="grow" />
              <button className="plain" onClick={() => patch((s) => ({ readings: [...s.readings, blankReading()] }))}><Icon name="plus" size={19} /> Another reading</button>
            </div>
          </Drop>
          <Problem>{problem.reading}</Problem>
        </section>
      </div>

      {/* ── step 3 ── */}
      <div className="launch">
        <button className="go" onClick={submit} disabled={busy || !!loading}>
          {busy ? "Checking…" : teacher ? (written.length > 1 ? `Check ${written.length} essays` : "Check the essay") : "Check my essay"}
        </button>
        <details className="settings">
          <summary><Icon name="sliders" /> Settings <Icon name="down" size={16} /></summary>
          <div className="sheet">
            <fieldset>
              <legend>How closely should it look?</legend>
              {Object.keys(LEVEL_TEXT).map((k) => (
                <label key={k}><input type="radio" name="level" checked={level === k} onChange={() => patch({ level: k })} /><span><b>{LEVEL_TEXT[k][0]}</b> {LEVEL_TEXT[k][1]}</span></label>
              ))}
            </fieldset>
            <label><input type="checkbox" checked={skipQuotes} onChange={(e) => patch({ skipQuotes: e.target.checked })} /><span><b>Allow quotations</b> Words inside quotation marks are not counted as copied.</span></label>
          </div>
        </details>
      </div>

      {/* ── what the marks mean, taught with one sentence ── */}
      <section className="lesson" aria-labelledby="lesson">
        <h2 id="lesson">What it looks for</h2>
        <blockquote><Icon name="book" /> <span>Trees in urban areas absorb pollutants and lower ambient temperatures during heatwaves.</span><cite>A sentence in the reading, Okonkwo (2020)</cite></blockquote>
        <dl>
          <div>
            <dt className="t-copied"><Icon name="copied" /> Copied word for word</dt>
            <dd className="paper"><span className="m copied">Trees in urban areas absorb pollutants and lower ambient temperatures</span> every summer.</dd>
          </div>
          <div>
            <dt className="t-similar"><Icon name="similar" /> Very similar wording</dt>
            <dd className="paper"><span className="m similar">Plants in cities absorb pollution and reduce ambient temperatures in heatwaves.</span></dd>
          </div>
          <div>
            <dt className="t-fine"><Icon name="tick" /> Your own words, with a citation</dt>
            <dd className="paper">Okonkwo (2020) shows that leafy streets stay cooler and have cleaner air when summers turn extreme.</dd>
          </div>
        </dl>
      </section>
    </main>
  );
}
