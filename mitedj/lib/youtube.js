const ID = /^[a-zA-Z0-9_-]{11}$/;

const HOSTS = new Set([
  'youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'youtu.be',
]);

const MARKERS = new Set(['embed', 'shorts', 'live', 'v', 'e', 'watch']);

function fromPath(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  for (let i = 0; i < parts.length; i += 1) {
    if (MARKERS.has(parts[i]) && ID.test(parts[i + 1] || '')) return parts[i + 1];
  }
  return '';
}

function youtubeId(input, depth = 0) {
  if (depth > 2) return '';
  const raw = String(input || '').trim();
  if (!raw) return '';
  if (ID.test(raw)) return raw;

  let url;
  try {
    url = new URL(raw);
  } catch {
    return '';
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';

  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  if (!HOSTS.has(host)) return '';

  if (host === 'youtu.be') {
    const id = (url.pathname.split('/').filter(Boolean)[0] || '').split('&')[0];
    return ID.test(id) ? id : '';
  }

  const linked = url.searchParams.get('u');
  if (linked) {
    const nested = youtubeId(linked.startsWith('http') ? linked : `https://www.youtube.com${linked.startsWith('/') ? '' : '/'}${linked}`, depth + 1);
    if (nested) return nested;
  }

  const queryId = url.searchParams.get('v');
  if (queryId && ID.test(queryId)) return queryId;

  return fromPath(url.pathname);
}

module.exports = { youtubeId };
