'use strict';
// node --require google-custom-search-dropin/register app.js   (or NODE_OPTIONS="--require google-custom-search-dropin/register")
// Activates only when CUSTOM_SEARCH_DROPIN_TOKEN is set, so it never breaks startup.
if (process.env.CUSTOM_SEARCH_DROPIN_TOKEN) {
    try { require('./index.js').install(); } catch (e) { process.emitWarning(`google-custom-search-dropin: ${e.message}`); }
}
