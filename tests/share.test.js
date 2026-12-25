// Run with: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const Share = require('../assets/js/share.js');

const base = 'https://mdshare.sacic.me/index.html';
const TEXT = '# Nedim Šačić\n\nÉté 🌞 "quotes" & <b>html</b> + / = # %20\n';
const hashOf = (link) => new URL(link).hash;

// Exactly what the first version of MD Share produced.
function oldLink(text, rest = '') {
    let binary = '';
    new TextEncoder().encode(text).forEach((byte) => { binary += String.fromCharCode(byte); });
    return `#md=${btoa(binary)}${rest}`;
}

test('a new link gives the same text back', async () => {
    const link = await Share.createLink({ text: TEXT, base, page: 'view.html' });
    assert.ok(link.startsWith('https://mdshare.sacic.me/view.html#d='));
    assert.match(hashOf(link), /^#d=[\w-]+$/);
    assert.deepEqual(await Share.readLink(hashOf(link)), { status: 'ok', text: TEXT, mode: null, expires: null });
});

test('links of the first version still open', async () => {
    assert.equal((await Share.readLink(oldLink(TEXT))).text, TEXT);
    const preview = await Share.readLink(oldLink(TEXT, '&mode=preview&exp=4000000000000'));
    assert.deepEqual(preview, { status: 'ok', text: TEXT, mode: 'preview', expires: 4000000000000 });
    assert.equal((await Share.readLink(oldLink(TEXT, '&exp=1700000000000'))).status, 'expired');
});

test('links damaged by chat apps still open', async () => {
    const text = '???>>>~~~ ûÿ';
    const link = oldLink(text);
    assert.match(link, /[+/]/);
    for (const damaged of [link.replace(/\+/g, ' '), link.replace(/=+$/, ''), `#md=${encodeURIComponent(link.slice(4))}`]) {
        assert.equal((await Share.readLink(damaged)).text, text);
    }
});

test('expiry, to the second', async () => {
    const expires = 1800000000000;
    const link = hashOf(await Share.createLink({ text: TEXT, base, page: 'view.html', expires }));
    assert.equal((await Share.readLink(link, expires - 1)).status, 'ok');
    const expired = await Share.readLink(link, expires);
    assert.deepEqual(expired, { status: 'expired', mode: null, expires });
});

test('explains what is not a document', async () => {
    assert.equal((await Share.readLink('')).status, 'none');
    assert.equal((await Share.readLink('#section')).status, 'none');
    for (const hash of ['#md=', '#d=', '#md=%%%', '#d=AAAA', '#d=////', '#md=gICA']) {
        assert.equal((await Share.readLink(hash)).status, 'broken', hash);
    }
});

test('a link cut in the middle is refused, not half shown', async () => {
    const link = hashOf(await Share.createLink({ text: TEXT.repeat(20), base, page: 'view.html' }));
    assert.equal((await Share.readLink(link.slice(0, link.length - 20))).status, 'broken');
});

test('a small link cannot fill the memory', async () => {
    const link = hashOf(await Share.createLink({ text: 'a'.repeat(20 * 1024 * 1024), base, page: 'view.html' }));
    assert.ok(link.length < 40000);
    assert.equal((await Share.readLink(link)).status, 'broken');
});

test('compression makes links shorter', async () => {
    const text = require('node:fs').readFileSync(require('node:path').join(__dirname, '../README.md'), 'utf8');
    const link = hashOf(await Share.createLink({ text, base, page: 'view.html' }));
    assert.ok(link.length < oldLink(text).length * 0.75, `${link.length} vs ${oldLink(text).length}`);
});

test('works without CompressionStream', async () => {
    const saved = globalThis.CompressionStream;
    globalThis.CompressionStream = undefined;
    try {
        const link = hashOf(await Share.createLink({ text: TEXT, base, page: 'index.html', mode: 'preview', expires: 4000000000000 }));
        assert.match(link, /^#md=/);
        assert.deepEqual(await Share.readLink(link), { status: 'ok', text: TEXT, mode: 'preview', expires: 4000000000000 });
    } finally {
        globalThis.CompressionStream = saved;
    }
});
