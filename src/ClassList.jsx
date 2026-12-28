import React from "react";
import { initials, percent, plural } from "./lib/advice";
import { Ribbon } from "./Marked";
import Icon from "./icons";

export default function ClassList({ state, rows, readings, go, onNext, patch, say }) {
  const download = () => {
    const cell = (v) => { const t = String(v); return `"${(/^[=+\-@\t]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`; };
    const csv = [["Student", "Words", "Copied word for word", "Very similar wording", "Passages", "Overall comment"],
      ...rows.map(({ e, r, name }) => [name, r.total, percent(r.copied, r.total), percent(r.similar, r.total), r.passages.length, e.overall])]
      .map((l) => l.map(cell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "class-list.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    say("Class list saved. Open it in Excel.");
  };
  const remove = (e, name) => {
    const before = state.essays;
    patch((s) => ({ essays: s.essays.filter((x) => x.id !== e.id) }));
    say(`${name} removed.`, () => patch({ essays: before }));
  };
  const flagged = rows.filter(({ r }) => r.passages.length).length;

  return (
    <main className="class">
      <div className="band">
        <div className="wrap">
          <div className="topline">
            <button className="link onnavy" onClick={() => go("setup")}><Icon name="left" /> Edit essays and readings</button>
            <span className="grow" />
            <button className="plain onnavy" onClick={download}><Icon name="table" size={19} /> Save list for Excel</button>
            <button className="plain onnavy solid" onClick={onNext}><Icon name="plus" size={19} /> Add another essay</button>
          </div>
          <div className="band-title">
            <div>
              <h1>{plural(rows.length, "essay")} checked</h1>
              <p className="band-sub">{flagged ? `${flagged} of ${rows.length} have passages to look at.` : "No copied or very similar wording was found."} Compared with {readings.map((r) => r.name).join(", ")}.</p>
            </div>
          </div>
        </div>
      </div>
      <div className="wrap lift">
        <section className="roster">
          <div className="listhead">
            <p><Icon name="people" /> Choose a student to see their passages.</p>
            <label>Show first <select value={state.sort || "most"} onChange={(e) => patch({ sort: e.target.value })}><option value="most">Most copied or similar</option><option value="name">Name, A to Z</option></select></label>
          </div>
          <table>
            <thead><tr><th scope="col">Student</th><th scope="col" className="wide">Where it appears in the essay</th><th scope="col">Copied</th><th scope="col">Very similar</th><th scope="col">Passages</th><th><span className="sr">Open or remove</span></th></tr></thead>
            <tbody>
              {rows.map(({ e, r, name }) => (
                <tr key={e.id} onClick={() => go("result", e.id)}>
                  <th scope="row">
                    <span className="avatar">{initials(name)}</span>
                    <span><button className="link" onClick={(x) => { x.stopPropagation(); go("result", e.id); }}>{name}</button><small>{plural(r.total, "word")}</small></span>
                  </th>
                  <td className="wide"><Ribbon result={r} small /></td>
                  <td data-l="Copied"><b className={r.copied ? "t-copied" : "none"}>{percent(r.copied, r.total)}</b></td>
                  <td data-l="Very similar"><b className={r.similar ? "t-similar" : "none"}>{percent(r.similar, r.total)}</b></td>
                  <td data-l="Passages"><span className={`tally-pill ${r.passages.length ? "some" : ""}`}>{r.passages.length}</span></td>
                  <td className="last">
                    <button className="mini square" aria-label={`Remove ${name}`} onClick={(x) => { x.stopPropagation(); remove(e, name); }}><Icon name="x" size={17} /></button>
                    <span className="open" aria-hidden="true"><Icon name="chev" /></span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}
