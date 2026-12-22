function clean(value, max) {
  return String(value || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);
}

const detailCache = new Map();
const inflight = new Map();

function cachedDetail(id) {
  const hit = detailCache.get(id);
  if (!hit) return null;
  if (Date.now() - hit.at < 60000) return hit;
  if (hit.missing) return null;
  if (hit.title && hit.title !== id && hit.seconds > 0) return hit;
  return null;
}

function packed(id, chosen, missing) {
  return {
    title: chosen.title || id,
    author: chosen.author || '',
    seconds: chosen.seconds || 0,
    missing: !!missing,
  };
}

function watchUrl(id) {
  return `https://www.youtube.com/watch?v=${id}`;
}

function absentStatus(status) {
  return status === 400 || status === 404;
}

async function readCatalog(response) {
  if (!response || !response.ok) return null;
  const data = await response.json();
  if (data && data.error) return null;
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
    if (absentStatus(response.status)) return { absent: true };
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
    if (absentStatus(response.status)) return { absent: true };
    if (!response.ok) return null;
    const data = await response.json();
    if (data && data.error) return { absent: true };
    const title = clean(data.title, 140);
    const author = clean(data.author_name || data.author, 80);
    if (!title && !author) return null;
    return { title, author, seconds: 0 };
  } catch {
    return null;
  }
}

async function fromPlayerClient(id, clientName, clientVersion) {
  try {
    const response = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
      method: 'POST',
      signal: AbortSignal.timeout(4000),
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0',
        Cookie: 'CONSENT=YES+1',
      },
      body: JSON.stringify({
        videoId: id,
        context: { client: { clientName, clientVersion, hl: 'en' } },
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

async function fromPlayer(id) {
  const remix = await fromPlayerClient(id, 'WEB_REMIX', '1.20241201.01.00');
  if (remix && (remix.title || remix.seconds > 0)) return remix;
  return fromPlayerClient(id, 'WEB', '2.20241201.01.00');
}

async function thumbMissing(id) {
  try {
    const response = await fetch(`https://i.ytimg.com/vi/${id}/mqdefault.jpg`, {
      method: 'HEAD',
      signal: AbortSignal.timeout(4000),
    });
    if (response.status === 404) return true;
    if (response.ok) return false;
    return null;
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
  const oembed = await fromOembed(id);
  if (oembed && !oembed.absent) parts.push(oembed);
  let chosen = choose(parts);
  if (!chosen.title || !(chosen.seconds > 0)) {
    const player = await fromPlayer(id);
    if (player) parts.push(player);
    chosen = choose(parts);
  }
  let noembed = null;
  if (!chosen.title) {
    noembed = await fromNoembed(id);
    if (noembed && !noembed.absent) parts.push(noembed);
    chosen = choose(parts);
  }
  let missing = false;
  if (!chosen.title) {
    const thumb = await thumbMissing(id);
    const catalogAbsent = !!(oembed && oembed.absent) || !!(noembed && noembed.absent);
    missing = thumb !== false && (thumb === true || catalogAbsent);
  }
  const result = packed(id, chosen, missing);
  detailCache.set(id, { ...result, at: Date.now() });
  return result;
}

async function videoMeta(id) {
  const hit = cachedDetail(id);
  if (hit) return packed(id, hit, hit.missing);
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
