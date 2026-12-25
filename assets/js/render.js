/*
 * Markdown to page. The text can come from a link written by anyone, so everything goes through
 * DOMPurify before it touches the page. The Content Security Policy in the HTML is the second lock.
 */
window.Render = (function () {
    'use strict';

    const { marked, DOMPurify, hljs } = window;
    const PREFIX = 'user-content-'; // Added by DOMPurify to ids, so a document can't imitate the page's own.

    // The few styles a document may set on itself. Nothing that could cover the page or load a file.
    const STYLES = ['text-align', 'color', 'background-color', 'font-size', 'font-weight', 'font-style', 'text-decoration-line', 'width', 'max-width'];
    const wanted = new Map();

    DOMPurify.addHook('uponSanitizeElement', (node, data) => {
        if (data.tagName === 'input' && node.getAttribute('type') !== 'checkbox') node.remove();
    });

    DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
        if (data.attrName === 'style') {
            const probe = document.createElement('i').style;
            probe.cssText = data.attrValue;
            wanted.set(node, STYLES.map((name) => [name, probe.getPropertyValue(name)]).filter(([, value]) => value && !/url|var|image|attr/i.test(value)));
            data.keepAttr = false;
        }
        // Only the language of a code block. Other classes could borrow the look of our own buttons.
        if (data.attrName === 'class' && !/^language-[\w+#.-]+$/.test(data.attrValue)) data.keepAttr = false;
    });

    DOMPurify.addHook('afterSanitizeAttributes', (node) => {
        for (const [name, value] of wanted.get(node) || []) node.style.setProperty(name, value);
        wanted.delete(node);
        if (node.tagName === 'INPUT') node.setAttribute('disabled', '');
        if (node.tagName === 'A' && node.hasAttribute('href') && !node.getAttribute('href').startsWith('#')) {
            node.setAttribute('target', '_blank');
            node.setAttribute('rel', 'noopener noreferrer');
        }
    });

    const OPTIONS = {
        USE_PROFILES: { html: true },
        FORBID_TAGS: ['form', 'button', 'textarea', 'select', 'option', 'style', 'dialog', 'fieldset', 'label', 'meter', 'progress'],
        ALLOW_DATA_ATTR: false,
        SANITIZE_NAMED_PROPS: true,
        RETURN_DOM_FRAGMENT: true,
    };

    // Same rule as GitHub, so tables of contents written for it work here too.
    const slug = (text) => text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

    /* Draws the document in target and returns its title. */
    function render(target, markdown) {
        const page = DOMPurify.sanitize(marked.parse(markdown, { gfm: true, breaks: true }), OPTIONS);

        const used = new Map();
        for (const heading of page.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
            const name = slug(heading.textContent);
            const count = used.get(name) || 0;
            used.set(name, count + 1);
            if (!heading.id && name) heading.id = PREFIX + name + (count ? `-${count}` : '');
        }

        for (const code of page.querySelectorAll('pre > code[class^="language-"]')) {
            const language = code.className.slice('language-'.length);
            if (hljs.getLanguage(language)) code.innerHTML = hljs.highlight(code.textContent, { language, ignoreIllegals: true }).value;
        }

        // Wide tables scroll on their own instead of stretching the page.
        for (const table of page.querySelectorAll('table')) {
            const frame = document.createElement('div');
            frame.className = 'table-frame';
            table.replaceWith(frame);
            frame.append(table);
        }

        const first = page.querySelector('h1, h2');
        const title = first ? first.textContent.trim() : '';
        target.replaceChildren(page);
        return title;
    }

    /* Links to a section scroll to it. Following them normally would replace the document in the address. */
    function followSections(target) {
        target.addEventListener('click', (event) => {
            const link = event.target.closest('a[href^="#"]');
            if (!link) return;
            event.preventDefault();
            let name = link.getAttribute('href').slice(1);
            try { name = decodeURIComponent(name); } catch { /* keep as written */ }
            const goal = document.getElementById(PREFIX + name) || document.getElementById(PREFIX + name.toLowerCase());
            if (goal && target.contains(goal)) goal.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
            else if (!name) target.scrollIntoView();
        });
    }

    return { render, followSections, slug };
})();
