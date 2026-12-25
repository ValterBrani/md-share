# Bundled libraries

Kept in the repository so that no third party can change the code that reads people's documents.

| File | Package | Version |
| --- | --- | --- |
| `marked.js` | marked, `lib/marked.umd.js` | 18.4.4 |
| `purify.js` | dompurify, `dist/purify.min.js` | 3.5.2 |
| `highlight.js` | @highlightjs/cdn-assets, `highlight.min.js` | 11.13.0 |

Update `purify.js` first when a new version is out: it is the one that blocks malicious links.
To update a file, run `npm pack <package>`, extract it, copy the file here, and change the version above.
