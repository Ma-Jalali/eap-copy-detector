import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyse, prepareReadings } from "./lib/engine";
import { EXAMPLE_ESSAY, EXAMPLE_READINGS } from "./lib/example";
import { blankEssay, blankReading } from "./lib/blank";
import Icon from "./icons";
import Setup from "./Setup";
import Results from "./Results";
import ClassList from "./ClassList";
import Report from "./Report";
import white from "./assets/sydney-white.webp";

const KEEP = "essay-copy-detector";
const fresh = (role = "student") => ({
  role, essays: [blankEssay()], readings: [blankReading()], level: "normal", skipQuotes: true, sort: "most", view: "setup", open: null,
});

/* work survives an accidental refresh, and is gone once the tab is closed */
function restore() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEEP));
    if (s && s.essays && s.essays.length && s.readings) return s;
  } catch (e) { /* storage is off, or empty */ }
  return fresh();
}

export default function App() {
  const [state, setState] = useState(restore);
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef();
  const { role, essays, readings, level, skipQuotes, view, open } = state;
  const teacher = role === "teacher";

  const patch = useCallback((p) => setState((s) => ({ ...s, ...(typeof p === "function" ? p(s) : p) })), []);
  const patchEssay = useCallback((id, p) => patch((s) => ({
    essays: s.essays.map((e) => (e.id === id ? { ...e, ...(typeof p === "function" ? p(e) : p) } : e)),
  })), [patch]);

  const say = useCallback((text, undo) => {
    clearTimeout(timer.current);
    setToast({ text, undo });
    timer.current = setTimeout(() => setToast(null), undo ? 9000 : 3500);
  }, []);

  useEffect(() => {
    const keep = () => { try { sessionStorage.setItem(KEEP, JSON.stringify(state)); } catch (e) { /* full or off */ } };
    const t = setTimeout(keep, 300);
    window.addEventListener("pagehide", keep);
    return () => { clearTimeout(t); window.removeEventListener("pagehide", keep); };
  }, [state]);

  /* the browser's own Back button moves between pages of the tool */
  const go = useCallback((next, id = null) => {
    window.history.pushState({ view: next, open: id }, "");
    patch({ view: next, open: id });
    window.scrollTo(0, 0);
  }, [patch]);
  useEffect(() => {
    window.history.replaceState({ view, open }, "");
    const back = (e) => { if (e.state && e.state.view) { patch({ view: e.state.view, open: e.state.open }); window.scrollTo(0, 0); } };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── checking ── */
  const used = useMemo(() => readings.filter((r) => r.text.trim())
    .map((r, i) => ({ ...r, name: r.name.trim() || `Reading ${i + 1}` })), [readings]);
  const prepared = useMemo(() => (view === "setup" ? null : prepareReadings(used)), [used, view]);
  const cache = useRef(new Map());
  const resultFor = useCallback((essay) => {
    const hit = cache.current.get(essay.id);
    if (hit && hit.prepared === prepared && hit.text === essay.text && hit.ignored === essay.ignored && hit.level === level && hit.skipQuotes === skipQuotes) return hit.result;
    const result = analyse(essay.text, prepared, { level, skipQuotes, ignored: essay.ignored });
    cache.current.set(essay.id, { prepared, text: essay.text, ignored: essay.ignored, level, skipQuotes, result });
    return result;
  }, [prepared, level, skipQuotes]);

  const written = essays.filter((e) => e.text.trim());
  const current = essays.find((e) => e.id === open) || written[0];

  const check = () => {
    setBusy(true);
    /* let the button show that it is working before the page does the sums */
    setTimeout(() => {
      const ready = teacher ? written : written.slice(0, 1);
      const pr = prepareReadings(used);
      patch((s) => ({
        essays: s.essays.filter((e) => e.text.trim() || s.essays.length === 1).map((e) => {
          if (!ready.includes(e)) return e;
          const r = analyse(e.text, pr, { level, skipQuotes, ignored: e.ignored });
          return { ...e, first: { copied: r.copied, similar: r.similar, total: r.total } };
        }),
      }));
      setBusy(false);
      if (ready.length > 1) go("class"); else go("result", ready[0].id);
    }, 40);
  };

  const example = () => {
    const before = state;
    const e = { ...blankEssay(), name: teacher ? "Example student" : "", text: EXAMPLE_ESSAY };
    const list = EXAMPLE_READINGS.map((r) => ({ ...blankReading(), ...r }));
    const r = analyse(e.text, prepareReadings(list), { level, skipQuotes });
    e.first = { copied: r.copied, similar: r.similar, total: r.total };
    patch({ essays: [e], readings: list });
    go("result", e.id);
    const had = before.essays.some((x) => x.text.trim()) || before.readings.some((x) => x.text.trim());
    say("This is an example essay.", had ? () => { setState({ ...before, view: "setup", open: null }); } : null);
  };

  const startAgain = () => {
    const before = state;
    setState(fresh(role));
    window.history.pushState({ view: "setup", open: null }, "");
    window.scrollTo(0, 0);
    say("Everything has been cleared.", () => setState(before));
  };
  const nextStudent = () => {
    const e = blankEssay();
    patch((s) => ({ essays: [...s.essays.filter((x) => x.text.trim()), e] }));
    go("setup");
    say("Your readings are still here. Add the next essay.");
  };

  const ready = view !== "setup" && prepared && used.length && written.length;
  const page = !ready ? "setup" : view === "class" && teacher && written.length > 1 ? "class" : "result";
  /* move the keyboard and screen reader to the new page's heading */
  const firstPage = useRef(true);
  useEffect(() => {
    if (firstPage.current) { firstPage.current = false; return; }
    const h = document.querySelector("main h1");
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }, [page, current && current.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const classRows = () => {
    const rows = written.map((e, i) => ({ e, r: resultFor(e), name: e.name.trim() || `Student ${i + 1}` }));
    const share = (r) => (r.total ? (r.copied + r.similar) / r.total : 0);
    return rows.sort((a, b) => (state.sort === "name" ? a.name.localeCompare(b.name) : share(b.r) - share(a.r)));
  };
  const rows = ready && teacher && written.length > 1 ? classRows() : null;
  const following = rows && page === "result" ? rows[rows.findIndex((x) => x.e.id === current.id) + 1] : null;
  const shared = { state, patch, patchEssay, say, go, teacher };

  return (
    <>
      <div className="screen">
        <header className="mast">
          <div className="wrap">
            <img src={white} alt="The University of Sydney" width="144" height="50" />
            <span className="product">Essay Copy Detector</span>
            <span className="grow" />
            {(page !== "setup" || written.length > 0 || used.length > 0) && (
              <button className="onblue" onClick={startAgain}>Start again</button>
            )}
          </div>
        </header>

        {page === "setup" && <Setup {...shared} used={used} written={written} busy={busy} onCheck={check} onExample={example} />}
        {page === "class" && <ClassList {...shared} rows={rows} onNext={nextStudent} />}
        {page === "result" && (
          <Results key={current.id} {...shared} essay={current} result={resultFor(current)} prepared={prepared} readings={used}
            many={!!rows} following={following} onNext={nextStudent} />
        )}

        <footer className="foot">
          <div className="wrap">
            <p><Icon name="lock" size={18} /> Your text stays on this computer. It is never uploaded, and it is cleared when you close this tab.</p>
            <p>This tool compares an essay only with the readings you add. It does not search the internet or look for AI writing.</p>
          </div>
        </footer>
      </div>

      {page === "result" && <Report essay={current} result={resultFor(current)} readings={used} prepared={prepared} teacher={teacher} />}

      <div className="toasts" role="status">
        {toast && (
          <div className="toast">
            <span>{toast.text}</span>
            {toast.undo && <button onClick={() => { toast.undo(); setToast(null); }}>Undo</button>}
          </div>
        )}
      </div>
    </>
  );
}
