/* The PDF reader is loaded only when someone opens a PDF, so it is served as
   separate files rather than bundled. Runs before "npm start" and "npm run build". */
const fs = require("fs"), path = require("path");
const from = path.join(__dirname, "../node_modules/pdfjs-dist/legacy/build");
const to = path.join(__dirname, "../public/pdfjs");
fs.mkdirSync(to, { recursive: true });
["pdf.min.mjs", "pdf.worker.min.mjs"].forEach((f) => fs.copyFileSync(path.join(from, f), path.join(to, f)));
