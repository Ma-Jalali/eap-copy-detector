/* Reads the text out of Word, PDF and plain text files, inside the browser. */

export const ACCEPT = ".docx,.pdf,.txt,.md";
const ext = (f) => (/\.([a-z0-9]+)$/i.exec(f.name) || ["", ""])[1].toLowerCase();
export const nameFromFile = (f) => f.name.replace(/\.[a-z0-9]+$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();

export async function readFile(file) {
  const kind = ext(file);
  if (file.size > 40e6) throw new Error(`${file.name} is too large. Copy the text and paste it in instead.`);
  let text;
  try {
    if (kind === "docx") text = await readDocx(file);
    else if (kind === "pdf") text = await readPdf(file);
    else if (kind === "txt" || kind === "md") text = await file.text();
  } catch (e) {
    throw new Error(`${file.name} could not be opened. Open it yourself, copy the text and paste it in instead.`);
  }
  if (text === undefined) {
    throw new Error(kind === "doc" || kind === "pages" || kind === "odt" || kind === "rtf"
      ? `${file.name} is an older or different file type. Save it as a Word document (.docx) or PDF, then try again.`
      : `${file.name} is not a Word, PDF or text file.`);
  }
  text = tidy(text);
  if (!text) {
    throw new Error(kind === "pdf"
      ? `${file.name} is a scanned picture, so there is no text to read. Type or paste the text in instead.`
      : `${file.name} has no text in it.`);
  }
  return text;
}

const tidy = (t) => t.replace(/\r\n?/g, "\n").replace(/[\u00AD\u200B\uFEFF]/g, "").replace(/\u00A0/g, " ")
  .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

/* A .docx is a zip holding word/document.xml */
async function readDocx(file) {
  const buf = await file.arrayBuffer(); const v = new DataView(buf);
  let end = buf.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip");
  let at = v.getUint32(end + 16, true);
  for (let i = 0; i < v.getUint16(end + 10, true); i++) {
    const nameLen = v.getUint16(at + 28, true);
    const name = new TextDecoder().decode(new Uint8Array(buf, at + 46, nameLen));
    if (name === "word/document.xml") {
      const method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), local = v.getUint32(at + 42, true);
      const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const raw = new Blob([new Uint8Array(buf, start, size)]);
      const xml = method === 0 ? await raw.text()
        : await new Response(raw.stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
      return textOfWordXml(xml);
    }
    at += 46 + nameLen + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  throw new Error("no document");
}

export function textOfWordXml(xml) {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const out = [];
  const walk = (node) => {
    for (const el of node.childNodes) {
      const tag = el.localName;
      if (tag === "Fallback") continue;
      if (tag === "t") out.push(el.textContent);
      else if (tag === "tab") out.push(" ");
      else if (tag === "br" || tag === "cr") out.push("\n");
      else { walk(el); if (tag === "p") out.push("\n\n"); }
    }
  };
  walk(doc);
  return out.join("");
}

let pdfjs;
async function readPdf(file) {
  if (!pdfjs) {
    const base = new URL(`${process.env.PUBLIC_URL || ""}/pdfjs/`, window.location.href).href;
    const lib = await import(/* webpackIgnore: true */ `${base}pdf.min.mjs`);
    lib.GlobalWorkerOptions.workerSrc = `${base}pdf.worker.min.mjs`;
    pdfjs = lib;
  }
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const { items } = await (await doc.getPage(p)).getTextContent();
    const lines = []; let line = null;
    items.forEach((it) => {
      if (it.str === undefined) return;
      if (!line) line = { t: "", y: it.transform[5], h: it.height };
      line.t += it.str; line.h = Math.max(line.h, it.height);
      if (it.hasEOL) { lines.push(line); line = null; }
    });
    if (line) lines.push(line);
    pages.push(lines.filter((l) => l.t.trim()));
  }
  doc.destroy();
  return joinPdfLines(pages);
}

/* rebuild sentences and paragraphs from printed lines */
export function joinPdfLines(pages) {
  /* running heads and page numbers sit at the edges of pages and repeat */
  const seen = new Map(); const shape = (l) => l.t.trim().toLowerCase().replace(/\d+/g, "#");
  const edge = (lines, i) => i < 2 || i >= lines.length - 2;
  pages.forEach((ls) => new Set(ls.filter((_, i) => edge(ls, i)).map(shape)).forEach((k) => seen.set(k, (seen.get(k) || 0) + 1)));
  const gaps = [];
  const kept = pages.map((ls) => ls.filter((l, i) => !(edge(ls, i) && (seen.get(shape(l)) > 2 || /^\s*(page\s*)?\d+\s*$/i.test(l.t)))));
  kept.forEach((ls) => ls.forEach((l, i) => { if (i) { const g = ls[i - 1].y - l.y; if (g > 0) gaps.push(g); } }));
  gaps.sort((a, b) => a - b);
  const usual = gaps[Math.floor(gaps.length / 2)] || 0;
  let out = "";
  kept.forEach((ls) => ls.forEach((l, i) => {
    const t = l.t.replace(/\s+/g, " ").trim();
    if (!out) { out = t; return; }
    const gap = i ? ls[i - 1].y - l.y : 0;
    if (/[a-z]-$/.test(out) && /^[a-z]/.test(t)) out = out.slice(0, -1) + t;
    else out += (i && usual && gap > usual * 1.45 ? "\n\n" : " ") + t;
  }));
  return out;
}
