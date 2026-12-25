/* The clean page: shows the document carried by the link, and nothing else. */
(function () {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const page = $('page');

    function message(title, text) {
        const heading = document.createElement('h1');
        heading.textContent = title;
        const detail = document.createElement('p');
        detail.textContent = text;
        page.replaceChildren(heading, detail);
        document.title = `${title} | MD Share`;
    }

    async function show() {
        const link = await window.Share.readLink(location.hash);
        $('edit').hidden = !(link.status === 'ok' && link.mode === 'preview');
        if (link.status === 'ok') {
            document.title = window.Render.render(page, link.text) || 'Shared document';
            $('edit').href = `index.html${location.hash.replace(/&mode=preview/, '')}`;
        } else if (link.status === 'expired') {
            const date = new Date(link.expires).toLocaleString('en-CA', { dateStyle: 'long', timeStyle: 'short' });
            message('This link has expired', `It stopped working on ${date.replace(/\.$/, '')}. Ask the person who sent it for a new one.`);
        } else if (link.status === 'broken') {
            message('This link is incomplete', 'Part of it was probably lost when it was copied or sent. Ask for it again, or paste the whole link in the address bar.');
        } else {
            message('There is no document here', 'A shared document is carried by its link. This address has none.');
        }
    }

    window.Render.followSections(page);
    window.addEventListener('hashchange', show);
    show();
})();
