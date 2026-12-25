/* The editor. Reading links is in share.js, drawing the page in render.js, the marker effect in marks.js. */
(function () {
    'use strict';

    const { Share, Render, Marks } = window;
    const $ = (id) => document.getElementById(id);
    const text = $('text');

    /* ---------- Messages ---------- */

    let toastTimer;
    function toast(message, action = null) {
        $('toast-text').textContent = message;
        $('toast-action').hidden = !action;
        if (action) {
            $('toast-action').textContent = action.label;
            $('toast-action').onclick = () => { hideToast(); action.run(); };
        }
        $('toast').classList.add('shown');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(hideToast, action ? 12000 : 3000);
    }
    function hideToast() {
        clearTimeout(toastTimer);
        $('toast').classList.remove('shown');
    }

    /* ---------- Draft: kept in this browser, so closing the tab loses nothing ---------- */

    const DRAFT = 'md-share-draft';
    function readDraft() {
        try { return JSON.parse(localStorage.getItem(DRAFT)) || { text: '', name: '' }; } catch { return { text: '', name: '' }; }
    }
    function saveDraft() {
        let message = text.value ? 'Saved in this browser' : '';
        try {
            if (text.value) localStorage.setItem(DRAFT, JSON.stringify({ text: text.value, name: fileName }));
            else localStorage.removeItem(DRAFT);
        } catch {
            message = 'Not saved. This browser refuses to store the text, so save it as a file.';
        }
        $('saved').textContent = message;
    }

    /* ---------- Drawing ---------- */

    const drawMarks = Marks($('marks'));
    let fileName = '';
    let title = '';
    let timer;

    function drawPage() {
        const empty = !text.value.trim();
        $('blank').hidden = !empty;
        $('page').hidden = empty;
        for (const id of ['clear', 'save', 'print', 'share']) $(id).disabled = empty;
        const words = (text.value.match(/[\p{L}\p{N}][\p{L}\p{N}'\u2019_-]*/gu) || []).length;
        $('count').textContent = empty ? '' : `${words.toLocaleString('en')} word${words === 1 ? '' : 's'}`;
        try {
            title = empty ? '' : Render.render($('page'), text.value);
        } catch (error) {
            const note = document.createElement('p');
            note.textContent = `This text can\u2019t be turned into a page: ${error.message}`;
            $('page').replaceChildren(note);
        }
    }

    text.addEventListener('input', () => {
        drawMarks(text.value);
        clearTimeout(timer);
        timer = setTimeout(() => { drawPage(); saveDraft(); }, 150);
    });
    window.addEventListener('pagehide', saveDraft);

    // Every replacement of the whole text can be undone, so no "Are you sure?".
    function setText(value, name = '', message = '') {
        const before = { text: text.value, name: fileName };
        clearTimeout(timer);
        text.value = value;
        fileName = name;
        drawMarks(value);
        drawPage();
        saveDraft();
        $('manuscript').scrollTop = 0;
        $('read').scrollTop = 0;
        if (!message) return;
        const lost = before.text.trim() && before.text !== value;
        toast(message, lost ? { label: 'Undo', run: () => setText(before.text, before.name) } : null);
    }

    // The page follows the text: same proportion of the way down.
    $('manuscript').addEventListener('scroll', () => {
        const from = $('manuscript');
        const to = $('read');
        const range = from.scrollHeight - from.clientHeight;
        if (range > 0) to.scrollTop = (from.scrollTop / range) * (to.scrollHeight - to.clientHeight);
    }, { passive: true });

    Render.followSections($('page'));

    /* ---------- Files ---------- */

    async function openFile(file) {
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) { toast(`${file.name} is over 2 MB, too large for this editor.`); return; }
        let content;
        try {
            content = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
            if (content.includes('\0')) throw new Error();
        } catch {
            toast(`${file.name} isn\u2019t a UTF-8 text file.`);
            return;
        }
        setText(content.replace(/\r\n?/g, '\n'), file.name, `${file.name} opened`);
    }

    const baseName = () => fileName.replace(/\.[^.]+$/, '') || Render.slug(title).slice(0, 60) || 'document';

    function saveFile() {
        if (!text.value.trim()) return;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([text.value], { type: 'text/markdown;charset=utf-8' }));
        link.download = `${baseName()}.md`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    }

    $('open').addEventListener('click', () => $('file').click());
    $('file').addEventListener('change', () => { openFile($('file').files[0]); $('file').value = ''; });
    $('save').addEventListener('click', saveFile);
    $('clear').addEventListener('click', () => { setText('', '', 'Text cleared'); text.focus(); });
    document.addEventListener('keydown', (event) => {
        if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 's') {
            event.preventDefault();
            saveFile();
        }
    });

    const hasFile = (event) => event.dataTransfer && [...event.dataTransfer.types].includes('Files');
    document.addEventListener('dragover', (event) => {
        if (!hasFile(event)) return;
        event.preventDefault();
        document.body.classList.add('dropping');
    });
    document.addEventListener('dragleave', (event) => { if (!event.relatedTarget) document.body.classList.remove('dropping'); });
    document.addEventListener('drop', (event) => {
        if (!hasFile(event)) return;
        event.preventDefault();
        document.body.classList.remove('dropping');
        openFile(event.dataTransfer.files[0]);
    });

    /* ---------- Print: the browser makes a PDF with real text, which html2pdf didn't ---------- */

    $('print').addEventListener('click', () => window.print());
    window.addEventListener('beforeprint', () => {
        clearTimeout(timer);
        drawPage();
        document.title = title || baseName(); // Browsers suggest it as the PDF's name.
    });
    window.addEventListener('afterprint', () => { document.title = 'MD Share'; });

    /* ---------- Write and Read, on a small screen ---------- */

    function showPane(name) {
        document.body.dataset.pane = name;
        $('tab-write').setAttribute('aria-pressed', String(name === 'write'));
        $('tab-read').setAttribute('aria-pressed', String(name === 'read'));
    }
    $('tab-write').addEventListener('click', () => showPane('write'));
    $('tab-read').addEventListener('click', () => showPane('read'));

    /* ---------- Share ---------- */

    const dialog = $('share-dialog');
    let run = 0;

    async function makeLink() {
        const mine = ++run;
        const mode = document.querySelector('input[name="mode"]:checked').value;
        const hours = Number($('expires').value);
        const expires = hours ? Date.now() + hours * 3600000 : null;
        const link = await Share.createLink({
            text: text.value,
            base: location.href,
            page: mode === 'edit' ? 'index.html' : 'view.html',
            mode: mode === 'preview' ? 'preview' : null,
            expires,
        });
        if (mine !== run) return;
        const size = link.length.toLocaleString('en');
        const tooLong = link.length > Share.MAX_LINK;
        $('link').value = tooLong ? '' : link;
        $('link').disabled = tooLong;
        $('copy').disabled = tooLong;
        const local = location.protocol === 'file:';
        $('link-note').className = tooLong || local ? 'problem' : '';
        const until = expires ? `Opens until ${new Date(expires).toLocaleString('en-CA', { dateStyle: 'long', timeStyle: 'short' }).replace(/\.$/, '')}.` : 'Opens forever.';
        $('link-note').textContent = tooLong
            ? `This document is too long for a link: ${size} characters, and browsers accept about ${Share.MAX_LINK.toLocaleString('en')}. Shorten it, or send the .md file.`
            : local ? 'This link only works on this computer, because the page was opened from a file. Use the online version to share.'
                : `${until} ${size} characters${link.length > 2000 ? ', which some messaging apps may cut. Test it once you\u2019ve sent it.' : '.'}`;
    }

    $('share').addEventListener('click', () => { makeLink(); dialog.showModal(); });
    $('share-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('change', makeLink);
    $('link').addEventListener('focus', () => $('link').select());
    $('copy').addEventListener('click', async () => {
        let copied = true;
        try {
            await navigator.clipboard.writeText($('link').value);
        } catch {
            $('link').select();
            copied = document.execCommand('copy');
        }
        if (copied) { dialog.close(); toast('Link copied'); } else $('link-note').textContent = 'The browser blocked the copy. The link is selected: press Ctrl+C.';
    });

    /* ---------- Start ---------- */

    const EXAMPLE = `# Weekend in Québec City

Two days, on foot, **without a car**.

## Saturday

1. Walk the walls from the *Saint-Louis* gate
2. Lunch on rue Saint-Jean
3. The [Plains of Abraham](https://www.ccbn-nbc.gc.ca/en/) before sunset

## Sunday

- [x] Book the ferry to Lévis
- [ ] Check the weather

| What | Price |
| --- | ---: |
| Ferry, both ways | $8 |
| Museum | $26 |

> Bring good shoes. The hills are real.

\`\`\`python
total = 8 + 26
print(f"{total} dollars each")
\`\`\`
`;
    $('example').addEventListener('click', () => setText(EXAMPLE, '', 'Example loaded'));

    async function start() {
        const link = await Share.readLink(location.hash);
        if (link.status !== 'none' && link.mode === 'preview') {
            location.replace(`view.html${location.hash}`); // Old "preview" links pointed here.
            return;
        }
        const draft = readDraft();
        if (!text.value) setText(draft.text, draft.name);
        if (link.status === 'none') return;
        history.replaceState(null, '', location.pathname); // The text is in the draft now: reloading is safe.
        if (link.status === 'ok') setText(link.text, '', 'Shared document opened. It\u2019s your own copy.');
        else if (link.status === 'expired') toast(`This link expired on ${new Date(link.expires).toLocaleDateString('en-CA', { dateStyle: 'long' })}. Ask for a new one.`);
        else toast('This link is incomplete. Part of it was probably lost when it was copied.');
    }
    window.addEventListener('hashchange', start);
    start();
})();
