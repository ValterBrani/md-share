/*
 * Highlights the Markdown signs (#, **, -, >) in the editor, like a marker on a manuscript.
 * The coloured copy sits under a transparent textarea, one <div> per line. Only changed lines are redrawn.
 */
window.Marks = (function () {
    'use strict';

    const LONG_LINE = 2000; // Past these sizes the text stays plain, so typing stays instant.
    const LONG_TEXT = 200000;

    const INLINE = new RegExp([
        /(?<code>`+)(?<codeText>.+?)\k<code>(?!`)/,
        /(?<open>!?\[)(?<label>[^\]]*)(?<middle>\]\()(?<url>[^()\s]*(?:\([^()\s]*\))?[^()\s]*(?:\s+"[^"]*")?)(?<close>\))/,
        /(?<strong>\*\*|__|~~)(?=\S)(?<strongText>.+?)(?<=\S)\k<strong>/,
        /(?<![\w*_])(?<em>[*_])(?=[^\s*_])(?<emText>[^*_]*[^\s*_])\k<em>(?![\w*_])/,
    ].map((r) => r.source).join('|'), 'g');

    const span = (kind, text) => {
        const node = document.createElement('span');
        node.className = kind;
        node.textContent = text;
        return node;
    };

    function inline(text, out) {
        let last = 0;
        for (const found of text.matchAll(INLINE)) {
            const g = found.groups;
            out.push(text.slice(last, found.index));
            if (g.code) out.push(span('mark', g.code), g.codeText, span('mark', g.code));
            else if (g.open) out.push(span('mark', g.open), g.label, span('mark', g.middle), span('soft', g.url), span('mark', g.close));
            else if (g.strong) out.push(span('mark', g.strong), span(g.strong === '~~' ? 'soft' : 'strong', g.strongText), span('mark', g.strong));
            else out.push(span('mark', g.em), g.emText, span('mark', g.em));
            last = found.index + found[0].length;
        }
        out.push(text.slice(last));
        return out;
    }

    function drawLine(text, inCode, plain) {
        const line = document.createElement('div');
        if (plain || text.length > LONG_LINE) { line.textContent = text; return line; }
        let found;
        if (/^\s{0,3}(`{3,}|~{3,})/.test(text)) line.append(span('mark', text));
        else if (inCode) line.append(text);
        else if ((found = /^(\s{0,3}#{1,6})(\s.*)$/.exec(text))) line.append(span('mark', found[1]), span('strong', found[2]));
        else if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(text)) line.append(span('mark', text));
        else if (/^\s*\|/.test(text)) line.append(...text.split(/(\|)/).map((part) => (part === '|' ? span('mark', '|') : part)));
        else if ((found = /^(\s*)((?:>\s?)+|(?:[-*+]|\d+[.)])(?=\s))(\s*(?:\[[ xX]\](?=\s))?)(.*)$/.exec(text))) {
            line.append(found[1], span('mark', found[2].trimEnd()), found[2].slice(found[2].trimEnd().length), found[3], ...inline(found[4], []));
        } else line.append(...inline(text, []));
        return line;
    }

    return function attach(target) {
        let before = [];
        return function draw(text) {
            const plain = text.length > LONG_TEXT;
            let fence = null;
            const now = text.split('\n').map((line) => {
                const inCode = fence !== null;
                const found = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
                if (found && !fence) fence = found[1];
                else if (found && found[1][0] === fence[0] && found[1].length >= fence.length && !line.slice(found[0].length).trim()) fence = null;
                return `${plain ? 'p' : inCode ? 'c' : 't'}${line}`;
            });
            let start = 0;
            while (start < before.length && start < now.length && before[start] === now[start]) start++;
            let end = 0;
            while (end < before.length - start && end < now.length - start && before[before.length - 1 - end] === now[now.length - 1 - end]) end++;
            for (let i = before.length - start - end; i > 0; i--) target.children[start].remove();
            const added = document.createDocumentFragment();
            for (const line of now.slice(start, now.length - end)) added.append(drawLine(line.slice(1), line[0] === 'c', line[0] === 'p'));
            target.insertBefore(added, target.children[start] || null);
            before = now;
        };
    };
})();
