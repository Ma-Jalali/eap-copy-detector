import React from "react";
import { percent, plural } from "./lib/advice";
import { Ribbon } from "./Marked";
import Icon from "./icons";

export default function ClassList({ state, rows, go, onNext, patch, say }) {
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

  return (
    <main className="wrap class">
      <div className="topline">
        <button className="link" onClick={() => go("setup")}><Icon name="left" /> Essays and readings</button>
        <span className="grow" />
        <button className="plain" onClick={download}><Icon name="table" size={19} /> Save list for Excel</button>
        <button className="plain strong" onClick={onNext}><Icon name="plus" size={19} /> Add another essay</button>
      </div>
      <h1>{plural(rows.length, "essay")} checked</h1>
      <div className="listhead">
        <p>Choose a student to see their passages.</p>
        <label>Show first <select value={state.sort || "most"} onChange={(e) => patch({ sort: e.target.value })}><option value="most">Most copied or similar</option><option value="name">Name, A to Z</option></select></label>
      </div>
      <table>
        <thead><tr><th scope="col">Student</th><th scope="col" className="wide">Where it appears in the essay</th><th scope="col">Copied</th><th scope="col">Very similar</th><th scope="col">Passages</th><th><span className="sr">Remove</span></th></tr></thead>
        <tbody>
          {rows.map(({ e, r, name }) => (
            <tr key={e.id} onClick={() => go("result", e.id)}>
              <th scope="row"><button className="link" onClick={(x) => { x.stopPropagation(); go("result", e.id); }}>{name}</button><small>{plural(r.total, "word")}</small></th>
              <td className="wide"><Ribbon result={r} small /></td>
              <td data-l="Copied"><b className={r.copied ? "t-copied" : ""}>{percent(r.copied, r.total)}</b></td>
              <td data-l="Very similar"><b className={r.similar ? "t-similar" : ""}>{percent(r.similar, r.total)}</b></td>
              <td data-l="Passages">{r.passages.length}</td>
              <td className="last"><button className="mini square" aria-label={`Remove ${name}`} onClick={(x) => { x.stopPropagation(); remove(e, name); }}><Icon name="x" size={17} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
