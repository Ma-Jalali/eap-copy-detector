# Essay Copy Detector

Puts an essay beside the readings it drew on and marks what was taken from them. Made for students and teachers of English for Academic Purposes at the University of Sydney.

**Live site:** https://ma-jalali.github.io/eap-copy-detector/

## How to use it

1. Paste the essay on the left, or open a Word or PDF file.
2. Paste each reading on the right and give it a name. Files can also be opened or dropped in.
3. Choose **Find matches**.

## What it marks

| Mark | Meaning |
| --- | --- |
| Shaded | Copied word for word. By default, four or more words in a row that match a reading. |
| Dotted | Closely reworded. The sentence follows a reading, with words swapped, reordered or changed in form. |

Each reading has its own colour. Choose a mark to see the matching place in the reading. The left and right arrow keys step through the matches.

The page gives percentages only. It does not judge how serious they are.

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| Mark runs of N words or longer | 4 | The shortest run of identical words that counts as copied (3 to 12). |
| Skip anything inside quotation marks | On | Quoted text is not counted. It still needs a citation. |

## Limits

- It compares the essay only with the readings you add. It does not search the internet or detect AI writing.
- Reworded sentences are found with word forms, a built-in list of related words, and word order. Unusual synonyms can be missed.
- The reference list at the end of an essay is not checked.
- Scanned PDFs have no text to read and cannot be opened.

## Privacy

Everything happens in the browser. Nothing is uploaded, and the texts are cleared when the tab is closed.

## Development

```
npm install
npm start
npm test
npm run build
```

The page is `src/App.jsx`. The comparison is in `src/lib/engine.js`, the related words in `src/lib/words.js`, and file reading in `src/lib/files.js`. Pushing to `main` publishes the site.
