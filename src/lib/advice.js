/* The words the tool uses to explain a problem and what to do about it.
   Kept short and plain: many readers are using English as a second language. */

export const KIND = {
  copied: { name: "Copied word for word", icon: "copied" },
  similar: { name: "Very similar wording", icon: "similar" },
};

/* "Chen, Urban Parks (2021)" → { inText: "Chen (2021)", brackets: "(Chen, 2021)" } */
export function citationFor(name) {
  const m = /^\s*([\p{Lu}][\p{L}'’-]+(?:\s+(?:and|&)\s+[\p{Lu}][\p{L}'’-]+|\s+et al\.?)?)[^\d]*\b((?:19|20)\d{2}[a-z]?)\b/u.exec(name);
  return m ? { inText: `${m[1]} (${m[2]})`, brackets: `(${m[1]}, ${m[2]})` } : { inText: "The author (year)", brackets: "(author, year)", guess: true };
}

export function whatIsWrong(p) {
  if (p.kind === "copied") {
    return p.cited
      ? "There is a citation, but these are the author’s exact words, so they also need quotation marks."
      : "These are the author’s exact words, with no quotation marks and no citation.";
  }
  return p.cited
    ? "There is a citation, but the sentence still follows the reading too closely. Changing a few words is not enough."
    : "Some words are different, but the sentence follows the reading closely and there is no citation.";
}

export function whatToDo(p) {
  const cite = p.cited ? "" : " Add the author and year.";
  return p.kind === "copied"
    ? `Write the idea again in your own words, or keep the exact words inside quotation marks.${cite}`
    : `Start the sentence in a different place and change how it is built, not only the words.${cite}`;
}

export const STARTERS = [
  (c) => `According to ${c.inText.replace(/^The/, "the")}, `,
  (c) => `${c.inText} argues that `,
  (c) => `${c.inText} found that `,
];

export const QUICK_NOTES = [
  "Put these exact words in quotation marks.",
  "Add a citation here.",
  "Change the sentence structure, not only the words.",
  "Explain this idea in your own words.",
];

export const percent = (part, whole) => `${whole ? ((part / whole) * 100).toFixed(1) : "0.0"}%`;
export const plural = (n, one, many = `${one}s`) => `${n.toLocaleString("en-AU")} ${n === 1 ? one : many}`;

export function feedbackText({ name, result, readings, notes, overall }) {
  const out = [`Feedback on ${name ? `${name}’s essay` : "your essay"}`, ""];
  out.push(`Copied word for word: ${percent(result.copied, result.total)} (${plural(result.copied, "word")} of ${result.total.toLocaleString("en-AU")})`);
  out.push(`Very similar wording: ${percent(result.similar, result.total)} (${plural(result.similar, "word")})`, "");
  if (overall) out.push(overall, "");
  result.passages.forEach((p) => {
    out.push(`${p.n}. ${KIND[p.kind].name}, from ${readings[p.si].name}`);
    out.push(`“${p.text.replace(/\s+/g, " ")}”`);
    out.push(notes[p.key] || `${whatIsWrong(p)} ${whatToDo(p)}`, "");
  });
  return out.join("\n").trim();
}

/* "Amira Hassan" → "AH" */
export const initials = (name) => (name.match(/[\p{L}\p{N}]+/gu) || ["?"]).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
