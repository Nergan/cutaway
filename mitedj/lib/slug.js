const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

const RESERVED = new Set([
  'api',
  'healthz',
  'favicon.ico',
  'robots.txt',
  'app.css',
  'home.js',
  'room.js',
  'boot.js',
  'state.json',
]);

function normalizeSlug(input) {
  const slug = String(input || '').trim().toLowerCase();
  if (!SLUG.test(slug)) return { error: 'invalid' };
  if (RESERVED.has(slug)) return { error: 'reserved' };
  return { slug };
}

module.exports = { normalizeSlug, RESERVED };
