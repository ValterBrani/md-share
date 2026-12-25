# MD Share

[Lire en français](README.fr.md)

Write Markdown and share it as a link. The document travels inside the link, so there is no account, no server and nothing to upload.

**[Open MD Share](https://mdshare.sacic.me/)**

![MD Share: Markdown with highlighted signs on the left, the finished page on the right](docs/screenshot.png)

## What it does

- **Write** with a live preview. Your text is saved in your browser as you type.
- **Open** a `.md` or `.txt` file, or drop it on the page. **Save** it back as `.md`.
- **Print or PDF**: a clean document with real, selectable text and working links.
- **Share** as a link, in one of three ways:
  - the page alone, best for a CV
  - the page with an Edit button
  - the editor
- Light and dark themes, on a computer or a phone.

It reads GitHub Flavored Markdown: tables, task lists, code with syntax highlighting, and links to headings.

## About shared links

- **Anyone with the link can read the document.** Don't put passwords or private data in it.
- **Expiry is a courtesy, not a lock.** An expired link no longer opens, but the text is still inside it, and someone who knows how can decode it. Hiding it for real would take a server.
- **Long documents make long links.** The text is compressed, and MD Share warns you past 2,000 characters, where some messaging apps start cutting links. The limit is 32,000.
- Links made with earlier versions still work.

## Security

A shared link can be written by anyone, so the document is treated as untrusted:

- [DOMPurify](https://github.com/cure53/DOMPurify) removes scripts and anything that could imitate the page.
- A Content Security Policy blocks inline scripts and outgoing requests, in case something gets through.
- The libraries are included in the repository instead of being loaded from a CDN.

Images in a document are loaded from where they are hosted, so that site can see the reader's IP address.

## Run it locally

```bash
git clone https://github.com/ValterBrani/md-share.git
```

Then open `index.html`. There is nothing to build.

| File | Role |
| --- | --- |
| `index.html`, `assets/js/app.js` | The editor |
| `view.html`, `assets/js/view.js` | The page a reader sees |
| `assets/js/share.js` | Creates and reads links |
| `assets/js/render.js` | Turns Markdown into safe HTML |
| `assets/js/marks.js` | Highlights the Markdown signs in the editor |
| `assets/vendor/` | marked, DOMPurify and highlight.js |

The tests cover the link format, including links from earlier versions. Run them with Node 22 or later:

```bash
node --test
```

## License

[MIT](LICENSE). The libraries keep their own licenses, in `assets/vendor/`. The Atkinson Hyperlegible fonts are under the [SIL Open Font License](assets/fonts/OFL.txt).
