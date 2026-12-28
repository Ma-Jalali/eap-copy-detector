import React, { useRef, useState } from "react";
import { countWords, LEVELS } from "./lib/engine";
import { ACCEPT, nameFromFile, readFile } from "./lib/files";
import { plural } from "./lib/advice";
import Icon from "./icons";
import { Hero, EssaySpot, BooksSpot, SpotCompare, SpotRewrite, SpotClass, SpotReport, SpotPrivate } from "./art";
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
  const [tune, setTune] = useState(false);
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

  const essayWords = written.reduce((a, e) => a + countWords(e.text), 0);
  const perks = teacher ? [
    [SpotClass, "A whole class at once", "Add every essay together and see who needs help first."],
    [SpotReport, "Feedback ready to send", "Write a note on each passage, then print a report or copy it into an email."],
    [SpotPrivate, "Private", "Student work never leaves this computer."],
  ] : [
    [SpotCompare, "See it side by side", "Each passage appears next to the reading it came from, with the matching words marked."],
    [SpotRewrite, "Practise your own words", "Hide the reading, write the idea again, and see straight away if it is different enough."],
    [SpotPrivate, "Private", "Your essay never leaves this computer."],
  ];

  return (
    <main className="setup">
      <section className="hero">
        <div className="wrap">
          <div className="hero-text">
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
              <button className="ghost" onClick={onExample}><Icon name="play" /> See an example</button>
            </div>
            <ul className="assure">
              {["Nothing is uploaded", "Opens Word and PDF", "Finds reworded copies"].map((t) => <li key={t}><span><Icon name="check" size={13} /></span>{t}</li>)}
            </ul>
          </div>
          <Hero />
        </div>
      </section>

      <div className="wrap">
        <div className="steps">
          {/* ── step 1 ── */}
          <section className="step" ref={essayBox} aria-labelledby="s1">
            <header>
              <span className="num">1</span>
              <div><h2 id="s1">{teacher ? "Add the essays" : "Add your essay"}</h2><p>{teacher ? "Paste one, or choose a whole class of files." : "Paste it in, or choose a Word or PDF file."}</p></div>
              {written.length > 0 && <span className="done"><Icon name="check" size={15} /> {list ? plural(written.length, "essay") : plural(essayWords, "word")}</span>}
            </header>
            <Drop className="panel" onFiles={addEssays}>
              {!list && shown.map((e) => (
                <React.Fragment key={e.id}>
                  {teacher && (
                    <div className="row head">
                      <Icon name="person" />
                      <input value={e.name} onChange={(x) => patchEssay(e.id, { name: x.target.value })} placeholder="Student’s name (optional)" aria-label="Student’s name" />
                    </div>
                  )}
                  <div className="field">
                    <textarea className="paper big" value={e.text} aria-label={teacher ? "Essay text" : "Your essay"} placeholder=" "
                      onChange={(x) => { patchEssay(e.id, { text: x.target.value }); if (problem.essay) setProblem((p) => ({ ...p, essay: null })); }} />
                    <div className="empty" aria-hidden="true"><EssaySpot /><b>{teacher ? "Paste an essay here" : "Paste your essay here"}</b><span>or drop a Word or PDF file onto this box</span></div>
                  </div>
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
                <span className="hint">{teacher ? "Word or PDF. Pick as many as you like." : "Word or PDF"}</span>
                <span className="grow" />
                {teacher && written.length > 0 && written.length === essays.length
                  && <button className="plain" onClick={() => patch((s) => ({ essays: [...s.essays, blankEssay()] }))}><Icon name="plus" size={19} /> Paste another</button>}
              </div>
            </Drop>
            <Problem>{problem.essay}</Problem>
          </section>

          <span className="versus" aria-hidden="true"><Icon name="swap" size={22} /></span>

          {/* ── step 2 ── */}
          <section className="step" ref={readingBox} aria-labelledby="s2">
            <header>
              <span className="num">2</span>
              <div><h2 id="s2">{teacher ? "Add the readings they used" : "Add the readings you used"}</h2><p>The articles or chapters the essay is based on.</p></div>
              {used.length > 0 && <span className="done"><Icon name="check" size={15} /> {plural(used.length, "reading")}</span>}
            </header>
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
                    <div className="field">
                      <textarea className={`paper ${readings.length === 1 ? "tall" : ""}`} value={r.text} aria-label={`Text of reading ${i + 1}`} placeholder={readings.length === 1 ? " " : "Paste this reading here"}
                        onChange={(e) => { setReading(r.id, { text: e.target.value }); if (problem.reading) setProblem((p) => ({ ...p, reading: null })); }} />
                      {readings.length === 1 && <div className="empty" aria-hidden="true"><BooksSpot /><b>Paste a reading here</b><span>or drop Word or PDF files onto this box</span></div>}
                    </div>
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
        <section className="launch" aria-labelledby="s3">
          <span className="num">3</span>
          <div className="ready">
            <h2 id="s3">{teacher ? (written.length > 1 ? "Check the essays" : "Check the essay") : "Check your essay"}</h2>
            <ul>
              <li className={written.length ? "ok" : ""}><Icon name={written.length ? "tick" : "ring"} size={18} /> {written.length ? (list ? `${plural(written.length, "essay")} added` : "Essay added") : "No essay yet"}</li>
              <li className={used.length ? "ok" : ""}><Icon name={used.length ? "tick" : "ring"} size={18} /> {used.length ? `${plural(used.length, "reading")} added` : "No reading yet"}</li>
            </ul>
          </div>
          <button className="tune" aria-expanded={tune} aria-controls="settings" onClick={() => setTune(!tune)}><Icon name="sliders" /> Settings <Icon name="down" size={16} /></button>
          <button className="go" onClick={submit} disabled={busy || !!loading}>
            {busy ? "Checking…" : teacher ? (written.length > 1 ? `Check ${written.length} essays` : "Check the essay") : "Check my essay"} <Icon name="right" size={22} />
          </button>
          {tune && (
            <div className="sheet" id="settings">
              <fieldset>
                <legend>How closely should it look?</legend>
                {Object.keys(LEVEL_TEXT).map((k) => (
                  <label key={k} className={level === k ? "picked" : ""}><input type="radio" name="level" checked={level === k} onChange={() => patch({ level: k })} /><span><b>{LEVEL_TEXT[k][0]}</b>{LEVEL_TEXT[k][1]}</span></label>
                ))}
              </fieldset>
              <label className="allow"><input type="checkbox" checked={skipQuotes} onChange={(e) => patch({ skipQuotes: e.target.checked })} /><span><b>Allow quotations</b>Words inside quotation marks are not counted as copied.</span></label>
            </div>
          )}
        </section>

        {/* ── what the marks mean, taught with one sentence ── */}
        <section className="lesson" aria-labelledby="lesson">
          <div className="lesson-head"><h2 id="lesson">What it looks for</h2><p>One sentence from a reading, used in three different ways.</p></div>
          <figure className="origin">
            <span className="origin-ic"><Icon name="book" size={22} /></span>
            <blockquote>Trees in urban areas absorb pollutants and lower ambient temperatures during heatwaves.</blockquote>
            <figcaption>The sentence in the reading, Okonkwo (2020)</figcaption>
          </figure>
          <ol className="cases">
            <li className="case c-copied">
              <h3><span><Icon name="copied" /></span>Copied word for word</h3>
              <p className="paper"><span className="m copied">Trees in urban areas absorb pollutants and lower ambient temperatures</span> every summer.</p>
              <footer><Icon name="x" size={17} /> Needs quotation marks and a citation</footer>
            </li>
            <li className="case c-similar">
              <h3><span><Icon name="similar" /></span>Very similar wording</h3>
              <p className="paper"><span className="m similar">Plants in cities absorb pollution and reduce ambient temperatures in heatwaves.</span></p>
              <footer><Icon name="x" size={17} /> Too close. Swapping words is not enough</footer>
            </li>
            <li className="case c-fine">
              <h3><span><Icon name="check" /></span>Your own words, with a citation</h3>
              <p className="paper">Okonkwo (2020) shows that leafy streets stay cooler and have cleaner air when summers turn extreme.</p>
              <footer><Icon name="check" size={17} /> A new sentence, and the author is named</footer>
            </li>
          </ol>
        </section>

        <ul className="perks">
          {perks.map(([Art, title, text]) => <li key={title}><Art /><div><h3>{title}</h3><p>{text}</p></div></li>)}
        </ul>
      </div>
    </main>
  );
}
