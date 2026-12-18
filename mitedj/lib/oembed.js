function clean(value, max) {
  return String(value || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);
}

const lengthCache = new Map();

function cachedLength(id) {
  const hit = lengthCache.get(id);
  if (!hit) return null;
  if (hit.seconds || Date.now() - hit.at < 60000) return hit.seconds;
  return null;
}

async function videoLength(id) {
  const cached = cachedLength(id);
  if (cached !== null) return cached;
  const at = Date.now();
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
    if (!response.ok) throw new Error('status');
    const data = await response.json();
    const seconds = Math.round(Number(data && data.videoDetails && data.videoDetails.lengthSeconds));
    const safe = seconds > 0 && seconds < 86400 ? seconds : 0;
    lengthCache.set(id, { seconds: safe, at });
    return safe;
  } catch {
    lengthCache.set(id, { seconds: 0, at });
    return 0;
  }
}

async function videoMeta(id) {
  const [meta, seconds] = await Promise.all([
    fetchMeta(id),
    videoLength(id),
  ]);
  if (seconds) meta.seconds = seconds;
  return meta;
}

async function fetchMeta(id) {
  const endpoint = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`;
  try {
    const response = await fetch(endpoint, {
      signal: AbortSignal.timeout(4000),
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0',
      },
    });
    if (!response.ok) return { title: id, author: '' };
    const data = await response.json();
    return {
      title: clean(data.title, 140) || id,
      author: clean(data.author_name, 80),
    };
  } catch {
    return { title: id, author: '' };
  }
}

module.exports = { videoMeta, videoLength };
