function clean(value, max) {
  return String(value || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);
}

const detailCache = new Map();
const inflight = new Map();

function cachedDetail(id) {
  const hit = detailCache.get(id);
  if (!hit) return null;
  if (Date.now() - hit.at < 60000) return hit;
  if (hit.title && hit.title !== id && hit.seconds > 0) return hit;
  return null;
}

function watchUrl(id) {
  return `https://www.youtube.com/watch?v=${id}`;
}

async function readCatalog(response) {
  if (!response || !response.ok) return null;
  const data = await response.json();
  const title = clean(data.title, 140);
  const author = clean(data.author_name || data.author, 80);
  if (!title && !author) return null;
  return { title, author, seconds: 0 };
}

async function fromOembed(id) {
  try {
    const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(id))}`, {
      signal: AbortSignal.timeout(4000),
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0',
      },
    });
    return await readCatalog(response);
  } catch {
    return null;
  }
}

async function fromNoembed(id) {
  try {
    const response = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(watchUrl(id))}`, {
      signal: AbortSignal.timeout(4000),
      headers: { Accept: 'application/json' },
    });
    return await readCatalog(response);
  } catch {
    return null;
  }
}

async function fromPlayer(id) {
  try {
    const response = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
      method: 'POST',
      signal: AbortSignal.timeout(4000),
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0',
      },
      body: JSON.stringify({
        videoId: id,
        context: { client: { clientName: 'WEB', clientVersion: '2.20241201.01.00', hl: 'en' } },
      }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const details = data && data.videoDetails;
    if (!details) return null;
    const seconds = Math.round(Number(details.lengthSeconds));
    const title = clean(details.title, 140);
    const author = clean(details.author, 80);
    if (!title && !author && !(seconds > 0)) return null;
    return {
      title,
      author,
      seconds: seconds > 0 && seconds < 86400 ? seconds : 0,
    };
  } catch {
    return null;
  }
}

function choose(parts) {
  const title = parts.map((part) => part && part.title).find((title) => title) || '';
  const author = parts.map((part) => part && part.author).find((author) => author) || '';
  const seconds = parts.map((part) => part && part.seconds).find((seconds) => seconds > 0) || 0;
  return { title, author, seconds };
}

async function lookup(id) {
  const parts = [];
  parts.push(await fromOembed(id));
  let chosen = choose(parts);
  if (!chosen.title || !(chosen.seconds > 0)) {
    parts.push(await fromPlayer(id));
    chosen = choose(parts);
  }
  if (!chosen.title || !(chosen.seconds > 0)) {
    parts.push(await fromNoembed(id));
    chosen = choose(parts);
  }
  detailCache.set(id, { ...chosen, at: Date.now() });
  return { title: chosen.title || id, author: chosen.author, seconds: chosen.seconds };
}

async function videoMeta(id) {
  const hit = cachedDetail(id);
  if (hit) return { title: hit.title || id, author: hit.author || '', seconds: hit.seconds || 0 };
  const pending = inflight.get(id);
  if (pending) return pending;
  const next = lookup(id).finally(() => {
    if (inflight.get(id) === next) inflight.delete(id);
  });
  inflight.set(id, next);
  return next;
}

async function videoLength(id) {
  const meta = await videoMeta(id);
  return meta.seconds || 0;
}

module.exports = { videoMeta, videoLength };
