'use strict';
// Redirects Google Custom Search JSON API requests (shut down 1 January 2027) to a drop-in with the same
// parameters and JSON. Covers fetch (Node 18+), and everything built on node:https: googleapis, axios,
// node-fetch, got, request. Every other URL is left alone.
const http = require('node:http');
const https = require('node:https');

const DEFAULT_ENDPOINT = 'https://automationnation--google-custom-search-api.apify.actor/customsearch/';
const PATTERN = /^https?:\/\/(?:www\.googleapis\.com|customsearch\.googleapis\.com)\/customsearch\//i;
const state = { token: null, endpoint: DEFAULT_ENDPOINT, installed: false };

/** Where a URL would be sent, or null if it isn't a Custom Search request. */
function rewrite(url) {
    const s = String(url);
    return PATTERN.test(s) ? s.replace(PATTERN, state.endpoint) : null;
}

function patchFetch() {
    const orig = globalThis.fetch;
    if (typeof orig !== 'function') return false;
    globalThis.fetch = function fetch(input, init) {
        const url = typeof input === 'string' || input instanceof URL ? String(input) : input && input.url;
        const target = url && rewrite(url);
        if (!target) return orig.call(this, input, init);
        const req = new Request(input instanceof Request ? input : url, init);
        const headers = new Headers(req.headers);
        headers.set('authorization', `Bearer ${state.token}`);
        return orig.call(this, new Request(target, { method: req.method, headers, body: req.body, duplex: 'half', signal: req.signal }));
    };
    return true;
}

function urlFromOptions(o) {
    const host = o.hostname || (o.host || '').replace(/:\d+$/, '');
    return `https://${host}${o.path || '/'}`;
}

function patchModule(mod) {
    for (const name of ['request', 'get']) {
        const orig = mod[name];
        mod[name] = function (...args) {
            let url; let opts = {}; let rest = args;
            if (typeof args[0] === 'string' || args[0] instanceof URL) {
                url = String(args[0]);
                if (args[1] && typeof args[1] === 'object') { opts = args[1]; rest = args.slice(2); } else rest = args.slice(1);
            } else if (args[0] && typeof args[0] === 'object') {
                opts = args[0]; rest = args.slice(1);
                url = urlFromOptions(opts);
            }
            const target = mod === https && url && rewrite(url);
            if (!target) return orig.apply(this, args);
            const t = new URL(target);
            const merged = { ...opts, protocol: t.protocol, hostname: t.hostname, port: t.port || undefined, path: t.pathname + t.search,
                headers: { ...(opts.headers || {}), host: t.host, authorization: `Bearer ${state.token}` } };
            delete merged.host; delete merged.href; delete merged.agent; delete merged.servername;
            const via = t.protocol === 'http:' ? http : https;
            return (name === 'get' ? via.get : via.request).call(via, merged, ...rest);
        };
    }
}

/**
 * Start redirecting. token: your Apify API token (default: CUSTOM_SEARCH_DROPIN_TOKEN, then APIFY_TOKEN).
 * endpoint: any server speaking the Custom Search JSON format (default: the hosted drop-in).
 */
function install({ token, endpoint } = {}) {
    token = token || process.env.CUSTOM_SEARCH_DROPIN_TOKEN || process.env.APIFY_TOKEN;
    if (!token) throw new Error('google-custom-search-dropin: pass { token } or set CUSTOM_SEARCH_DROPIN_TOKEN (your Apify API token).');
    state.token = token;
    endpoint = endpoint || process.env.CUSTOM_SEARCH_DROPIN_ENDPOINT || state.endpoint;
    state.endpoint = endpoint.endsWith('/') ? endpoint : `${endpoint}/`;
    if (!state.installed) {
        patchFetch();
        patchModule(https);
        state.installed = true;
    }
    return { endpoint: state.endpoint };
}

module.exports = { install, rewrite, DEFAULT_ENDPOINT };
