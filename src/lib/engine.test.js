import { analyse, bodyEnd, comparePassage, countWords, prepareReadings, splitSentences, tokenize } from "./engine";
import { STOP, stem, related } from "./words";
import { joinPdfLines, textOfWordXml } from "./files";
import { READINGS, TOO_CLOSE, FINE, READINGS_2, TOO_CLOSE_2, FINE_2 } from "./fixtures";
import { EXAMPLE_ESSAY, EXAMPLE_READINGS } from "./example";

const run = (essay, readings = READINGS, options) => analyse(essay, prepareReadings(readings), options);
const flagged = (r) => (r.copied + r.similar) / r.total;

describe("close copies with changed words", () => {
  test.each(TOO_CLOSE)("marks: %s", (s) => expect(flagged(run(s))).toBeGreaterThanOrEqual(0.45));
  test.each(FINE)("leaves alone: %s", (s) => expect(run(s).passages).toHaveLength(0));
  test("holds up on topics it was not written for", () => {
    const caught = TOO_CLOSE_2.filter((s) => flagged(run(s, READINGS_2)) >= 0.45).length;
    expect(caught).toBeGreaterThanOrEqual(11);
    expect(FINE_2.filter((s) => run(s, READINGS_2).passages.length)).toEqual([]);
  });
  test("names the words that were swapped", () => {
    const pr = prepareReadings(READINGS), r = analyse(TOO_CLOSE[4], pr);
    expect(comparePassage(r, r.passages[0], pr).changes).toEqual(expect.arrayContaining([["Trees", "Plants"], ["lower", "reduce"]]));
  });
});

describe("word-for-word copying", () => {
  const text = READINGS[0].text;
  test("a whole copied reading is all copied, one passage to a sentence", () => {
    const r = run(text);
    expect(r.copied).toBe(r.total);
    expect(r.passages).toHaveLength(4);
  });
  test("a run shorter than the setting is not marked", () => {
    expect(run("My street has access to parks nearby.").copied).toBe(0);
    expect(run("My street has access to parks nearby.", READINGS, { level: "strict" }).copied).toBe(3);
  });
  test("every word is counted exactly once", () => {
    const r = run([...TOO_CLOSE, text, ...FINE].join(" "));
    expect(r.copied + r.similar + r.quoted + r.clear).toBe(r.total);
    expect(r.passages.reduce((a, p) => a + p.copied, 0)).toBe(r.copied);
    expect(r.passages.reduce((a, p) => a + p.similar, 0)).toBe(r.similar);
  });
  test("agrees with a slow, simple count on 60 mixed-up essays", () => {
    const pool = [...READINGS, ...READINGS_2], all = pool.map((r) => r.text).join(" ").split(/\s+/);
    const src = pool.map((r) => tokenize(r.text).map((t) => t.n)), pr = prepareReadings(pool);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let t = 0; t < 60; t++) {
      const e = [];
      while (e.length < 120) { const i = Math.floor(rnd() * all.length); e.push(...all.slice(i, i + 1 + Math.floor(rnd() * 9))); }
      const text = e.join(" "), w = tokenize(text).map((x) => x.n), hit = new Set();
      w.forEach((_, i) => src.forEach((s) => s.forEach((__, j) => {
        let l = 0; while (i + l < w.length && j + l < s.length && w[i + l] === s[j + l]) l++;
        /* four or more in a row, not counting runs like "rather than only during" */
        const real = w.slice(i, i + l).some((x) => !STOP.has(x) && x.length > 2);
        if (l >= 4 && real) for (let k = 0; k < l; k++) hit.add(i + k);
      })));
      expect(analyse(text, pr).copied).toBe(hit.size);
    }
  });
  test("a passage that is left out no longer counts", () => {
    const r = run(text), after = run(text, READINGS, { ignored: [r.passages[0].key] });
    expect(after.passages).toHaveLength(3);
    expect(after.copied).toBe(r.copied - r.passages[0].copied);
  });
});

describe("quotations, citations and reference lists", () => {
  const line = "access to parks reduces stress and encourages physical activity";
  test.each([["“", "”"], ['"', '"'], ["‘", "’"], ["'", "'"]])("%s%s marks are respected", (a, b) => {
    const r = run(`Chen (2021) writes that ${a}${line}${b} in cities.`);
    expect([r.copied, r.similar, r.quoted]).toEqual([0, 0, 9]);
    expect(r.quotes[0].cited).toBe(true);
  });
  test("an apostrophe does not open a quotation", () => {
    expect(run(`The students' view is that ${line} and it's the council's job.`).copied).toBe(9);
  });
  test("notices when a copied passage has a citation", () => {
    expect(run(`It is said that ${line} (Chen, 2021).`).passages[0].cited).toBe(true);
    expect(run(`It is said that ${line}.`).passages[0].cited).toBe(false);
  });
  test("the reference list is not checked", () => {
    const essay = `${FINE[1]} ${FINE[2]}\n\nReferences\n\n${READINGS[0].text}`;
    expect(run(essay).copied).toBe(0);
    expect(essay.slice(bodyEnd(essay))).toMatch(/^References/);
  });
});

describe("text handling", () => {
  test("sentences survive abbreviations and decimals", () => {
    const t = "Smith et al. (2020) found a 3.5 per cent rise. Costs, e.g. rent, fell. Why?";
    expect(splitSentences(t).map((s) => t.slice(s.s, s.e))).toEqual(["Smith et al. (2020) found a 3.5 per cent rise.", "Costs, e.g. rent, fell.", "Why?"]);
  });
  test("a dash is not a word", () => expect(countWords("parks – which matter")).toBe(3));
  test("word forms and spellings meet", () => {
    expect(stem("organisation")).toBe(stem("organization"));
    expect(stem("neighbourhoods")).toBe(stem("neighborhood"));
    expect(related(stem("reduces"), stem("lowered"))).toBe(true);
    expect(related(stem("park"), stem("doctor"))).toBe(false);
  });
  test("reads paragraphs from Word", () => {
    expect(textOfWordXml('<w:document xmlns:w="x"><w:p><w:r><w:t>One </w:t></w:r><w:r><w:t>two</w:t></w:r></w:p><w:p><w:r><w:t>Three</w:t></w:r></w:p></w:document>').trim()).toBe("One two\n\nThree");
  });
  test("rejoins PDF lines and drops page numbers", () => {
    const page = (n, ...l) => [...l.map((t, i) => ({ t, y: 700 - i * 14 })), { t: String(n), y: 40 }];
    expect(joinPdfLines([page(1, "Access to parks re-", "duces stress and"), page(2, "helps people.", "It works.")])).toBe("Access to parks reduces stress and helps people. It works.");
  });
  test("empty and odd input is safe", () => {
    ["", "   ", "???", "—", "One"].forEach((t) => expect(run(t).passages).toEqual([]));
  });
});

test("the example shows copied and reworded passages", () => {
  const r = run(EXAMPLE_ESSAY, EXAMPLE_READINGS, { minRun: 4 });
  expect(r.passages.some((p) => p.kind === "copied")).toBe(true);
  expect(r.passages.some((p) => p.kind === "similar")).toBe(true);
  expect(r.copied + r.similar + r.quoted + r.clear).toBe(r.total);
});

test("the length of a copied run can be chosen", () => {
  const text = "My street has access to parks reduces stress nearby.";
  expect(run(text, READINGS, { minRun: 5 }).copied).toBe(5);
  expect(run(text, READINGS, { minRun: 6 }).copied).toBe(0);
});
