const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const https = require('node:https');
const dropin = require('../index.js');

const seen = [];
const BODY = { kind: 'customsearch#search', items: [{ title: 'Rust', link: 'https://www.rust-lang.org/', snippet: 'A language' }] };
let server;
test.before(async () => {
    server = http.createServer((req, res) => { seen.push({ url: req.url, auth: req.headers.authorization }); res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(BODY)); });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    dropin.install({ token: 'tok', endpoint: `http://127.0.0.1:${server.address().port}/customsearch/` });
});
test.after(() => server.close());
const GOOGLE = 'https://www.googleapis.com/customsearch/v1?key=AIza&cx=abc&q=rust';
const last = () => seen[seen.length - 1];

test('rewrite touches only Custom Search URLs', () => {
    assert.match(dropin.rewrite(GOOGLE), /\/customsearch\/v1\?key=AIza&cx=abc&q=rust$/);
    assert.match(dropin.rewrite('https://customsearch.googleapis.com/customsearch/v1/siterestrict?q=a'), /\/customsearch\/v1\/siterestrict\?q=a$/);
    assert.equal(dropin.rewrite('https://www.googleapis.com/youtube/v3/search?q=a'), null);
    assert.equal(dropin.rewrite('https://example.com/customsearch/v1'), null);
});

test('fetch', async () => {
    const j = await (await fetch(GOOGLE)).json();
    assert.equal(j.items[0].title, 'Rust');
    assert.deepEqual(last(), { url: '/customsearch/v1?key=AIza&cx=abc&q=rust', auth: 'Bearer tok' });
});

test('https.get with a URL string', async () => {
    const body = await new Promise((resolve, reject) => {
        https.get(GOOGLE, (res) => { let d = ''; res.on('data', (c) => { d += c; }); res.on('end', () => resolve(d)); }).on('error', reject);
    });
    assert.equal(JSON.parse(body).kind, 'customsearch#search');
    assert.equal(last().auth, 'Bearer tok');
});

test('https.request with options (as googleapis, axios and node-fetch call it)', async () => {
    const body = await new Promise((resolve, reject) => {
        const req = https.request({ hostname: 'www.googleapis.com', path: '/customsearch/v1?q=rust&num=3', method: 'GET', headers: { accept: 'application/json' } },
            (res) => { let d = ''; res.on('data', (c) => { d += c; }); res.on('end', () => resolve(d)); });
        req.on('error', reject); req.end();
    });
    assert.equal(JSON.parse(body).items[0].link, 'https://www.rust-lang.org/');
    assert.deepEqual(last(), { url: '/customsearch/v1?q=rust&num=3', auth: 'Bearer tok' });
});

test('other requests pass through untouched', async () => {
    const n = seen.length;
    const port = server.address().port;
    await (await fetch(`http://127.0.0.1:${port}/other`)).text();
    assert.equal(last().url, '/other');
    assert.equal(last().auth, undefined);
    assert.equal(seen.length, n + 1);
});
