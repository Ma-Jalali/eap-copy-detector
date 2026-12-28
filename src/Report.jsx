import React from "react";
import { comparePassage } from "./lib/engine";
import { KIND, percent, plural, whatIsWrong, whatToDo } from "./lib/advice";
import { MarkedEssay, pieces } from "./Marked";
import { tight } from "./Results";
import black from "./assets/sydney-black.webp";

/* shown only on paper, or in a saved PDF */
export default function Report({ essay, result, readings, prepared, teacher }) {
  const t = result.total;
  return (
    <article className="report" aria-hidden="true">
      <header>
        <img src={black} alt="The University of Sydney" width="150" />
        <div><h1>Essay copy report</h1><p>{essay.name ? `${essay.name}, ` : ""}{new Date().toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}</p></div>
      </header>
      <table className="tally">
        <tbody>
          <tr><th>Copied word for word</th><td><b>{percent(result.copied, t)}</b></td><td>{plural(result.copied, "word")} of {t.toLocaleString("en-AU")}</td></tr>
          <tr><th>Very similar wording</th><td><b>{percent(result.similar, t)}</b></td><td>{plural(result.similar, "word")}</td></tr>
          {result.quoted > 0 && <tr><th>In quotation marks</th><td><b>{percent(result.quoted, t)}</b></td><td>{plural(result.quotes.length, "quotation")}, {result.quotes.filter((q) => !q.cited).length} without a citation</td></tr>}
          <tr><th>No match found</th><td><b>{percent(result.clear, t)}</b></td><td>{plural(result.clear, "word")}</td></tr>
        </tbody>
      </table>
      <p className="with">Compared with: {readings.map((r) => r.name).join("; ")}. Other sources and AI writing are not checked.</p>
      {teacher && essay.overall && <section className="comment"><h2>Teacher’s comment</h2><p>{essay.overall}</p></section>}
      <h2>The essay</h2>
      <p className="key"><span className="m copied">Copied word for word</span> <span className="m similar">Very similar wording</span> <span className="m quoted">In quotation marks</span></p>
      <MarkedEssay result={result} still />
      {result.passages.length > 0 && <h2>Passages to look at</h2>}
      {result.passages.map((p) => {
        const c = comparePassage(result, p, prepared), r = readings[p.si];
        return (
          <section key={p.key} className="item">
            <h3>{p.n}. {KIND[p.kind].name}</h3>
            <p><b>Essay:</b> {pieces(result.essay, p.start, p.end, tight(c.left, result.essay))}</p>
            <p><b>{r.name}:</b> {pieces(r.text, p.srcView[0], p.srcView[1], tight(c.right, r.text))}</p>
            <p className="advice-line">{(teacher && essay.notes[p.key]) || `${whatIsWrong(p)} ${whatToDo(p)}`}</p>
          </section>
        );
      })}
    </article>
  );
}
