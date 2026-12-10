# google-custom-search-dropin (Node.js)

**Google's Custom Search JSON API shuts down on 1 January 2027. This keeps Node.js code that calls it working, with one line or one environment variable and no other changes.**

Requests to `https://www.googleapis.com/customsearch/v1` (also `customsearch.googleapis.com` and `/v1/siterestrict`) go to a hosted drop-in instead. It takes the same parameters (`q`, `num`, `start`, `gl`, `hl`, `lr`, `cr`, `safe`, `dateRestrict`, `siteSearch`, `searchType=image`, …) and returns the same JSON (`items[].title`, `link`, `snippet`, `displayLink`, `searchInformation`, `queries`). Your old `key` and `cx` are ignored.

It works with **`googleapis` (`google.customsearch('v1').cse.list`), `fetch`, axios, node-fetch, got** and anything else built on `node:https`. Every other request goes out exactly as before. No dependencies.

## Install

```bash
npm install github:retracn/google-custom-search-dropin-js
```

You need an Apify API token: create a [free Apify account](https://console.apify.com/sign-up) and copy the token from [Settings → API & Integrations](https://console.apify.com/settings/integrations). The free plan's monthly credit covers about 1,000 searches.

## Option 1: one line in your code

```js
require('google-custom-search-dropin').install(); // reads CUSTOM_SEARCH_DROPIN_TOKEN, or APIFY_TOKEN
// ESM: import { install } from 'google-custom-search-dropin'; install();

// your existing code, unchanged
const { google } = require('googleapis');
const res = await google.customsearch('v1').cse.list({ auth: process.env.GOOGLE_API_KEY, cx: process.env.GOOGLE_CX, q: 'best crm for startups' });
for (const item of res.data.items) console.log(item.title, item.link);
```

## Option 2: no code change (apps you don't maintain)

```bash
npm install github:retracn/google-custom-search-dropin-js
export CUSTOM_SEARCH_DROPIN_TOKEN=your_apify_token
export NODE_OPTIONS="--require google-custom-search-dropin/register"
```

Without `CUSTOM_SEARCH_DROPIN_TOKEN`, the register hook does nothing.

## Cost

The hosted drop-in ([Google Custom Search API on Apify](https://apify.com/automationnation/google-custom-search-api)) costs $5 per 1,000 searches of up to 10 results, the same as Google charged, and $4 on Apify's Gold plan and above. Searches that return nothing are free.

Paste one of your current request URLs into the [migration checker](https://retracn.github.io/automationnation-actors/tools/custom-search-migration-checker/) to see the converted request and test it live.

## Options

```js
install({ token: '...', endpoint: 'https://your-own-endpoint/customsearch/' });
```

`endpoint` (or `CUSTOM_SEARCH_DROPIN_ENDPOINT`) points the redirect at any server that speaks the Custom Search JSON format, including your own. `rewrite(url)` shows where a URL would go.

## How it works

`install()` wraps `globalThis.fetch` and `https.request` / `https.get`. When a URL starts with Google's Custom Search address it swaps in the drop-in address and adds `Authorization: Bearer <token>`. About 100 lines: read [`index.js`](index.js).

Python? Use [`pip install git+https://github.com/retracn/google-custom-search-dropin`](https://github.com/retracn/google-custom-search-dropin).

Not affiliated with Google. "Google" and "Custom Search" are Google's trademarks.

## Related drop-ins

| Fixes | Install |
|---|---|
| [youtube-transcript in production](https://github.com/retracn/youtube-transcript-cloud-js) | `npm install youtube-transcript-cloud` |
| [google-trends-api with dailyTrends working](https://github.com/retracn/google-trends-api-cloud) | `npm install google-trends-api-cloud` |
| [app-store-scraper reviews past 500](https://github.com/retracn/app-store-scraper-cloud) | `npm install app-store-scraper-cloud` |
| [Amadeus flight search after the shutdown](https://github.com/retracn/amadeus-cloud) | `npm install amadeus-cloud` |

For AI agents: the [AutomationNation MCP server](https://github.com/retracn/automationnation-mcp) (`npx -y automationnation-mcp`).
