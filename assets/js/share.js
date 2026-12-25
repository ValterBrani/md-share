/*
 * Share links: the document travels inside the link, after the #, so it never reaches a server.
 *
 *   Current links   #d=<Base64URL of deflated JSON {"text", "exp"}>[&mode=preview]
 *   Older links     #md=<Base64 of the text>[&mode=preview][&exp=<milliseconds>]
 *
 * Older links are still out there and must keep opening.
 */
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.Share = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
    'use strict';

    const MAX_LINK = 32000; // Longer links are cut or refused by some browsers.
    const MAX_TEXT = 5 * 1024 * 1024; // A tiny link can inflate to gigabytes. Stop there.

    function toBase64Url(bytes) {
        let binary = '';
        for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    // Repairs what chat apps do to Base64: "+" turned into a space, "=" escaped or dropped.
    function fromBase64(text) {
        let clean = text;
        try { clean = decodeURIComponent(text); } catch { /* not escaped */ }
        clean = clean.replace(/ /g, '+').replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
        return Uint8Array.from(atob(clean), (c) => c.charCodeAt(0));
    }

    async function pipe(bytes, transform, limit = Infinity) {
        const reader = new Blob([bytes]).stream().pipeThrough(transform).getReader();
        const chunks = [];
        let size = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.length;
            if (size > limit) { reader.cancel().catch(() => {}); throw new Error('Too large'); }
            chunks.push(value);
        }
        const out = new Uint8Array(size);
        let at = 0;
        for (const chunk of chunks) { out.set(chunk, at); at += chunk.length; }
        return out;
    }

    /* expires: milliseconds, or null. page: 'view.html' or 'index.html'. */
    async function createLink({ text, base, page, mode = null, expires = null }) {
        const data = { text };
        if (expires) data.exp = Math.floor(expires / 1000);
        let hash;
        if (root.CompressionStream) {
            const bytes = new TextEncoder().encode(JSON.stringify(data));
            hash = `#d=${toBase64Url(await pipe(bytes, new root.CompressionStream('deflate-raw')))}`;
        } else {
            hash = `#md=${toBase64Url(new TextEncoder().encode(text))}`;
        }
        if (mode) hash += `&mode=${mode}`;
        if (expires && hash.startsWith('#md=')) hash += `&exp=${data.exp * 1000}`;
        return new URL(page + hash, base).href;
    }

    /*
     * Returns { status, text, expires, mode }.
     * status: 'none' (no document in the address), 'ok', 'expired' or 'broken'.
     */
    async function readLink(hash, now = Date.now()) {
        const found = /^#(d|md)=([^&]*)(.*)$/s.exec(hash);
        if (!found) return { status: 'none' };
        const [, kind, body, rest] = found;
        const params = new URLSearchParams(rest);
        const result = { status: 'broken', mode: params.get('mode') === 'preview' ? 'preview' : null, expires: null };
        try {
            const bytes = fromBase64(body);
            const decode = (data) => new TextDecoder('utf-8', { fatal: true }).decode(data);
            if (kind === 'd') {
                const data = JSON.parse(decode(await pipe(bytes, new root.DecompressionStream('deflate-raw'), MAX_TEXT)));
                if (typeof data.text !== 'string') return result;
                result.text = data.text;
                if (Number.isFinite(data.exp)) result.expires = data.exp * 1000;
            } else {
                result.text = decode(bytes);
                const expires = parseInt(params.get('exp'), 10);
                if (Number.isFinite(expires)) result.expires = expires;
            }
        } catch {
            return result;
        }
        if (!result.text) return result;
        if (result.expires !== null && now >= result.expires) return { status: 'expired', mode: result.mode, expires: result.expires };
        result.status = 'ok';
        return result;
    }

    return { MAX_LINK, createLink, readLink };
});
