# Essay Copy Detector

Compares an essay with its readings and shows which sentences were copied, which were only slightly changed, and where they came from. Made for students and teachers of English for Academic Purposes.

**Live site:** https://ma-jalali.github.io/eap-copy-detector/

## What it marks

| Mark | Meaning |
| --- | --- |
| Red, solid line | **Copied word for word.** By default, four or more words in a row that match a reading. |
| Gold, dashed line | **Very similar wording.** The sentence follows a reading closely, with some words swapped, reordered or changed in form. |
| Blue line | **In quotation marks.** Not counted as copied. Quotations without a citation are pointed out. |

The reference list at the end of an essay is not checked. The tool gives percentages and passages, and does not judge how serious they are.

## For students

1. Add your essay and the readings you used. Paste the text, or choose Word or PDF files.
2. Choose **Check my essay**.
3. Go through the passages. **Rewrite this** hides the reading, suggests ways to begin, and checks your new sentence as you type.
4. Copy the finished essay back into your document.

## For teachers

Choose **I am a teacher** to add several essays at once (each file name becomes the student's name), see the whole class in one list, write notes on each passage, and print or copy feedback. The class list can be saved for Excel.

## Limits

- It compares an essay only with the readings you add. It does not search the internet or detect AI writing.
- Near-copies are found with word forms, a built-in list of related words, and word order. Unusual synonyms can be missed, so a result of "no match" is not proof.
- Scanned PDFs have no text to read and cannot be opened.

## Privacy

Everything happens in the browser. Nothing is uploaded, and the text is cleared when the tab is closed.

## Development

```
npm install
npm start
npm test
npm run build
```

The comparison is in `src/lib/engine.js`, the related words in `src/lib/words.js`, and file reading in `src/lib/files.js`. `src/lib/fixtures.js` holds the sentences used to measure accuracy. Pushing to `main` publishes the site.
