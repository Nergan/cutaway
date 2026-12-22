const crypto = require('crypto');

const { createLimiter } = require('./lib/limit');
const { videoMeta } = require('./lib/oembed');
const { normalizeSlug } = require('./lib/slug');
const { issue, read } = require('./lib/session');
const { connect } = require('./lib/store');
const { youtubeId } = require('./lib/youtube');

const VIDEO = /^[a-zA-Z0-9_-]{11}$/;
const HOUR = 60 * 60 * 1000;
const MIRROR_HOSTS = new Set([
  'nargan-projects.hf.space',
  'huggingface.co',
  'nargan.onrender.com',
  'nargan.vercel.app',
  'nergan.github.io',
  'naragan.gitlab.io',
  'nargan.pages.dev',
  'mitedj.pages.dev',
  'nargan.tngl.sh',
]);

const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': [
    "default-src 'self'",
    "img-src 'self' https://i.ytimg.com",
    "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://accounts.google.com",
    "script-src 'self' https://www.youtube.com https://s.ytimg.com",
    "style-src 'self'",
    "connect-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self' https://nargan-projects.hf.space https://huggingface.co https://nargan.onrender.com https://nargan.vercel.app https://nergan.github.io https://naragan.gitlab.io https://nargan.pages.dev https://mitedj.pages.dev https://nargan.tngl.sh",
  ].join('; '),
};

let files = null;

function staticFiles() {
  if (files) return files;
  const fs = require('fs');
  const path = require('path');
  const loadFile = (name, type) => ({ type, body: fs.readFileSync(path.join(__dirname, 'public', name)) });
  files = {
    '/app.css': loadFile('app.css', 'text/css; charset=utf-8'),
    '/path.js': loadFile('path.js', 'text/javascript; charset=utf-8'),
    '/home.js': loadFile('home.js', 'text/javascript; charset=utf-8'),
    '/room.js': loadFile('room.js', 'text/javascript; charset=utf-8'),
    '/boot.js': loadFile('boot.js', 'text/javascript; charset=utf-8'),
    '/favicon.png': loadFile('favicon.png', 'image/png'),
  };
  return files;
}

function lookupFile(pathname) {
  try {
    return staticFiles()[pathname] || null;
  } catch {
    return null;
  }
}

function publicPrefix(header) {
  return String(header || '').trim() === '/mitedj' ? '/mitedj' : '';
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}

const EYE = '<svg class="eye" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path class="eye-slash" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 5l16 14"/></svg>';

function homeHtml(prefix) {
  const suggested = crypto.randomUUID();
  const base = `${prefix || ''}/`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base href="${base}">
<title>MiteDJ</title>
<link rel="icon" href="favicon.png" type="image/png">
<link rel="stylesheet" href="app.css">
</head>
<body class="home-page">
<main class="home">
<h1>MiteDJ</h1>
<p class="lead">Viewers order YouTube videos. The room owner plays the queue.</p>
<div class="pair" id="pair">
<form id="create" class="card" method="post" action="${base}">
<h2>Create a room</h2>
<label for="create-slug">Room name</label>
<input id="create-slug" name="username" autocomplete="username" maxlength="63" spellcheck="false" placeholder="${suggested}">
<label for="create-password">Password</label>
<div class="secret">
<input id="create-password" name="password" type="password" autocomplete="new-password" maxlength="200" required>
<button type="button" class="peek" data-for="create-password" data-tip="Show password" aria-label="Show password">${EYE}</button>
</div>
<p class="warn">Choose a password and keep it. It cannot be recovered. It is not saved on the server, and this page cannot read the browser password manager. Do not put the password in the stream title, chat, or a public note. Anyone who has it can delete the room and its queue. It is shown once, then only the owner session remains in this browser.</p>
<button type="submit">Create</button>
<p id="create-error" class="err"></p>
</form>
<form id="enter" class="card" method="post" action="${base}">
<h2>Enter a room</h2>
<label for="enter-slug">Room name</label>
<input id="enter-slug" name="username" autocomplete="username" maxlength="63" spellcheck="false" required>
<label for="enter-password">Password</label>
<div class="secret">
<input id="enter-password" name="password" type="password" autocomplete="current-password" maxlength="200" required>
<button type="button" class="peek" data-for="enter-password" data-tip="Show password" aria-label="Show password">${EYE}</button>
</div>
<button type="submit">Enter</button>
<p id="enter-error" class="err"></p>
</form>
</div>
<div id="created" class="card" hidden>
<p class="warn">Password shown once. It is blurred and copied. It is not stored. The room opens in a few seconds.</p>
<input id="shown" type="password" readonly autocomplete="off" spellcheck="false" aria-label="Room password">
<div class="row">
<button type="button" id="reveal">Show</button>
<button type="button" id="copy">Copy</button>
<button type="button" id="open">Open room</button>
</div>
<p id="copy-state"></p>
</div>
</main>
<noscript>JavaScript is required.</noscript>
<script src="path.js"></script>
<script src="home.js"></script>
</body>
</html>`;
}

function noticeHtml(heading, message, prefix) {
  const base = `${prefix || ''}/`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base href="${base}">
<title>MiteDJ</title>
<link rel="icon" href="favicon.png" type="image/png">
<link rel="stylesheet" href="app.css">
</head>
<body class="home-page">
<main class="home">
<h1>MiteDJ</h1>
<section class="card">
<h2>${esc(heading)}</h2>
<p>${esc(message)}</p>
<a class="button" href="${base}">Go to the home page</a>
</section>
</main>
</body>
</html>`;
}

const DOCK_ICON = {
  left: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M4 4h6v16H4z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M13 5h7v14h-7z"/></svg>',
  right: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M14 4h6v16h-6z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M4 5h7v14H4z"/></svg>',
  bottom: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M4 14h16v6H4z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M4 4h16v7H4z"/></svg>',
};

function dockButton(id, place) {
  const label = {
    left: 'Queue on the left',
    right: 'Queue on the right',
    bottom: 'Queue under the video',
  }[place];
  return `<button type="button" id="${id}" class="icon-btn" data-place="${place}" data-tip="${label}" aria-label="${label}">${DOCK_ICON[place]}</button>`;
}

function roomHtml(slug, prefix) {
  const safe = esc(slug);
  const base = `${prefix || ''}/`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base href="${base}">
<title>MiteDJ</title>
<link rel="icon" href="favicon.png" type="image/png">
<link rel="stylesheet" href="app.css">
<script src="path.js"></script>
<script src="boot.js"></script>
</head>
<body class="room-page" data-slug="${safe}">
<div class="room">
<aside>
<div class="list-wrap">
<div id="list"></div>
<div class="film-bar" id="film-bar" hidden><div class="film-bar-thumb"></div></div>
<div class="dock-tools">
${dockButton('dock-left', 'left')}
${dockButton('dock-right', 'right')}
${dockButton('dock-bottom', 'bottom')}
<button type="button" id="hide" class="icon-btn" data-tip="Hide the queue" aria-label="Hide the queue" aria-expanded="true">
<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M15 6l-6 6 6 6"/></svg>
</button>
</div>
</div>
<div class="side-controls">
<p id="paused" hidden>The queue is paused. New videos are not accepted.</p>
<form id="order" method="post" action="${base}">
<div id="order-preview" class="order-float" hidden></div>
<p id="order-error" class="err order-float" hidden></p>
<div class="order-fields">
<input name="url" placeholder="YouTube link" spellcheck="false" autocomplete="off" required>
<input name="note" maxlength="80" placeholder="Name or message" autocomplete="off">
</div>
<button type="submit" data-tip="Order" aria-label="Order">
<svg class="order-plus" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 5v14M5 12h14"/></svg>
</button>
</form>
<div id="owner" hidden>
<button type="button" id="freeze" class="switch" aria-pressed="false" data-tip="Pause the queue" aria-label="Pause the queue">
<svg class="icon-pause" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
<svg class="icon-play" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M8 5v14l12-7z"/></svg>
</button>
<button type="button" id="clear-queue" data-tip="Clear the queue" aria-label="Clear the queue">
<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 7h9M4 12h9M4 17h6M16 15l5 5M21 15l-5 5"/></svg>
</button>
<button type="button" id="delete-room" data-tip="Delete room" aria-label="Delete room">
<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13"/></svg>
</button>
</div>
</div>
<div class="resizer" id="resizer" data-tip="Drag to resize"></div>
</aside>
<main>
<div class="dock-tools stage-tools">
${dockButton('open-left', 'left')}
${dockButton('open-right', 'right')}
${dockButton('open-bottom', 'bottom')}
</div>
<div id="stage"><p class="empty">Loading queue</p></div>
<button type="button" id="skip" hidden data-tip="Skip to the next video" aria-label="Skip">Skip</button>
</main>
</div>
<noscript>JavaScript is required.</noscript>
<script src="room.js"></script>
</body>
</html>`;
}

function write(res, status, body, type, extra) {
  const data = Buffer.from(body);
  res.writeHead(status, {
    ...SECURITY,
    'Content-Type': type,
    'Content-Length': data.length,
    'Cache-Control': 'no-store',
    ...extra,
  });
  res.end(data);
}

function text(res, status, body) {
  write(res, status, body, 'text/plain; charset=utf-8');
}

function html(res, status, body) {
  write(res, status, body, 'text/html; charset=utf-8');
}

function json(res, status, body, setCookie) {
  write(res, status, JSON.stringify(body), 'application/json; charset=utf-8', setCookie ? { 'Set-Cookie': setCookie } : null);
}

const ORDER_CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

function orderJson(res, status, body) {
  write(res, status, JSON.stringify(body), 'application/json; charset=utf-8', ORDER_CORS);
}

function file(res, item) {
  res.writeHead(200, {
    ...SECURITY,
    'Content-Type': item.type,
    'Content-Length': item.body.length,
    'Cache-Control': 'no-store',
  });
  res.end(item.body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let failed = false;
    const fail = (status, error) => {
      if (failed) return;
      failed = true;
      const err = new Error(error);
      err.status = status;
      err.error = error;
      reject(err);
    };
    req.on('data', (chunk) => {
      if (failed) return;
      size += chunk.length;
      if (size > 8192) {
        fail(413, 'large');
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (failed) return;
      if (size === 0) return resolve({});
      try {
        const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!value || typeof value !== 'object' || Array.isArray(value)) fail(400, 'json');
        else resolve(value);
      } catch {
        fail(400, 'json');
      }
    });
    req.on('error', () => fail(400, 'json'));
  });
}

function pathnameOf(req) {
  try {
    let pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (pathname.length > 1 && pathname.endsWith('/')) pathname = pathname.slice(0, -1);
    return pathname;
  } catch {
    return '';
  }
}

function segment(value) {
  try {
    const text = decodeURIComponent(value);
    return text.includes('/') ? '' : text;
  } catch {
    return '';
  }
}

function sameOrigin(req) {
  const site = req.headers['sec-fetch-site'];
  if (site === 'same-origin') return true;
  const origin = req.headers.origin;
  if (!origin) return site === 'none';
  let host;
  try { host = new URL(origin).host; } catch { return false; }
  const expected = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  return host === expected || MIRROR_HOSTS.has(host);
}

function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    const parts = forwarded.split(',');
    return parts[parts.length - 1].trim() || 'unknown';
  }
  return req.socket.remoteAddress || 'unknown';
}

function readCookie(req) {
  const raw = req.headers.cookie;
  if (!raw) return '';
  for (const part of raw.split(';')) {
    const text = part.trim();
    if (!text.startsWith('mitedj=')) continue;
    let value = text.slice('mitedj='.length);
    if (value.includes('%')) {
      try { value = decodeURIComponent(value); } catch { return ''; }
    }
    return value;
  }
  return '';
}

function sessionSlugs(state, req) {
  return read(state.secret, readCookie(req));
}

function cookieHeader(state, req, slugs) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const path = publicPrefix(req.headers['x-mitedj-prefix']) || '/';
  const value = issue(state.secret, slugs);
  const base = [`mitedj=${value}`, 'HttpOnly', `Path=${path}`, 'Max-Age=15552000'];
  const firstParty = base.concat(['SameSite=Lax']);
  if (proto === 'https') firstParty.push('Secure');
  // pages.dev embeds this app in a cross-site frame, where Lax cookies are dropped.
  const framed = base.concat(['SameSite=None', 'Secure', 'Partitioned']);
  return [firstParty.join('; '), framed.join('; ')];
}

function grant(slugs, slug) {
  return slugs.filter((item) => item !== slug).concat(slug).slice(-40);
}

function cleanNote(value) {
  return String(value || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 80);
}

function toClient(room, owner) {
  return {
    frozen: !!room.frozen,
    owner: !!owner,
    items: (room.queue || []).filter((item) => VIDEO.test(item.videoId || '')).map((item) => ({
      videoId: item.videoId,
      title: item.title || item.videoId,
      author: item.author || '',
      note: item.note || '',
      repeat: !!item.repeat,
      watched: !!item.watched,
      seconds: Number(item.seconds) > 0 ? Math.round(Number(item.seconds)) : 0,
    })),
  };
}

async function createRoom(state, req, res, ip) {
  if (!state.allow(`create:${ip}`, 8, HOUR)) return json(res, 429, { error: 'rate' });
  if (!state.db) return json(res, 503, { error: 'down' });
  const body = await readJson(req);
  const name = normalizeSlug(body.slug);
  if (name.error) return json(res, 400, { error: name.error });
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 1) return json(res, 400, { error: 'password' });
  if (password.length > 200) return json(res, 400, { error: 'long' });
  const created = await state.db.createRoom(name.slug, password);
  if (!created.ok) return json(res, 409, { error: created.error || 'taken' });
  return json(res, 200, { slug: name.slug }, cookieHeader(state, req, grant(sessionSlugs(state, req), name.slug)));
}

async function enterRoom(state, req, res, ip) {
  if (!state.allow(`enter:${ip}`, 30, HOUR)) return json(res, 429, { error: 'rate' });
  if (!state.db) return json(res, 503, { error: 'down' });
  const body = await readJson(req);
  const name = normalizeSlug(body.slug);
  if (name.error) return json(res, 400, { error: name.error === 'reserved' ? 'missing' : 'invalid' });
  if (!state.allow(`enter:${ip}:${name.slug}`, 20, HOUR)) return json(res, 429, { error: 'rate' });
  const password = typeof body.password === 'string' ? body.password : '';
  const result = await state.db.checkPassword(name.slug, password);
  if (result === 'missing') return json(res, 404, { error: 'missing' });
  if (result !== 'ok') return json(res, 403, { error: 'bad' });
  await state.db.touch(name.slug, null);
  return json(res, 200, { slug: name.slug }, cookieHeader(state, req, grant(sessionSlugs(state, req), name.slug)));
}

async function previewVideo(state, req, res, ip) {
  if (!state.allow(`preview:${ip}`, 40, 10 * 60 * 1000)) return json(res, 429, { error: 'rate' });
  let url = '';
  try {
    url = new URL(req.url, 'http://127.0.0.1').searchParams.get('url') || '';
  } catch {
    url = '';
  }
  const videoId = youtubeId(url);
  if (!videoId) return json(res, 400, { error: 'invalid' });
  const meta = await videoMeta(videoId);
  if (meta.missing) return json(res, 404, { error: 'absent' });
  return json(res, 200, {
    videoId,
    title: meta.title && meta.title !== videoId ? meta.title : '',
    author: meta.author || '',
    seconds: meta.seconds || 0,
  });
}

async function orderVideo(state, req, res, ip, slug, reply = json) {
  if (!state.allow(`order:${ip}`, 40, 10 * 60 * 1000)) return reply(res, 429, { error: 'rate' });
  if (!state.db) return reply(res, 503, { error: 'down' });
  const body = await readJson(req);
  const videoId = youtubeId(body.url);
  if (!videoId) return reply(res, 400, { error: 'invalid' });
  const result = await state.db.order(slug, videoId, cleanNote(body.note), () => videoMeta(videoId));
  if (!result.error) return reply(res, 200, { ok: true, repeat: !!result.repeat });
  const status = result.error === 'missing' || result.error === 'absent' ? 404 : result.error === 'frozen' ? 423 : 409;
  return reply(res, status, { error: result.error });
}

async function deleteItem(state, req, res, ip, raw, videoId) {
  if (!state.allow(`mutate:${ip}`, 60, 60 * 1000)) return json(res, 429, { error: 'rate' });
  const name = normalizeSlug(raw);
  if (name.error || !VIDEO.test(videoId)) return json(res, 404, { error: 'missing' });
  if (!sessionSlugs(state, req).includes(name.slug)) return json(res, 401, { error: 'owner' });
  if (!state.db) return json(res, 503, { error: 'down' });
  await readJson(req);
  const ok = await state.db.removeItem(name.slug, videoId);
  if (!ok) return json(res, 404, { error: 'missing' });
  return json(res, 200, { ok: true });
}

async function saveSeconds(state, req, res, ip, raw, videoId) {
  if (!state.allow(`seconds:${ip}`, 60, 60 * 1000)) return json(res, 429, { error: 'rate' });
  const name = normalizeSlug(raw);
  if (name.error || !VIDEO.test(videoId)) return json(res, 404, { error: 'missing' });
  if (!state.db) return json(res, 503, { error: 'down' });
  const body = await readJson(req);
  const seconds = Math.round(Number(body.seconds));
  if (!(seconds > 0) || seconds >= 86400) return json(res, 400, { error: 'invalid' });
  const room = await state.db.getRoom(name.slug);
  if (!room) return json(res, 404, { error: 'missing' });
  const item = (room.queue || []).find((entry) => entry && entry.videoId === videoId);
  if (!item) return json(res, 404, { error: 'missing' });
  if (Number(item.seconds) > 0) return json(res, 200, { ok: true, seconds: Math.round(Number(item.seconds)) });
  await state.db.setSeconds(name.slug, videoId, seconds);
  return json(res, 200, { ok: true, seconds });
}

async function markWatched(state, req, res, ip, raw, videoId) {
  if (!state.allow(`mutate:${ip}`, 60, 60 * 1000)) return json(res, 429, { error: 'rate' });
  const name = normalizeSlug(raw);
  if (name.error || !VIDEO.test(videoId)) return json(res, 404, { error: 'missing' });
  if (!sessionSlugs(state, req).includes(name.slug)) return json(res, 401, { error: 'owner' });
  if (!state.db) return json(res, 503, { error: 'down' });
  await readJson(req);
  const ok = await state.db.markWatched(name.slug, videoId);
  if (!ok) return json(res, 404, { error: 'missing' });
  return json(res, 200, { ok: true });
}

async function forgetRepeat(state, req, res, ip, raw, videoId) {
  if (!state.allow(`mutate:${ip}`, 60, 60 * 1000)) return json(res, 429, { error: 'rate' });
  const name = normalizeSlug(raw);
  if (name.error || !VIDEO.test(videoId)) return json(res, 404, { error: 'missing' });
  if (!sessionSlugs(state, req).includes(name.slug)) return json(res, 401, { error: 'owner' });
  if (!state.db) return json(res, 503, { error: 'down' });
  await readJson(req);
  const ok = await state.db.forgetRepeat(name.slug, videoId);
  if (!ok) return json(res, 404, { error: 'missing' });
  return json(res, 200, { ok: true });
}

async function moveItem(state, req, res, ip, raw, videoId) {
  if (!state.allow(`mutate:${ip}`, 60, 60 * 1000)) return json(res, 429, { error: 'rate' });
  const name = normalizeSlug(raw);
  if (name.error || !VIDEO.test(videoId)) return json(res, 404, { error: 'missing' });
  if (!sessionSlugs(state, req).includes(name.slug)) return json(res, 401, { error: 'owner' });
  if (!state.db) return json(res, 503, { error: 'down' });
  const body = await readJson(req);
  if (!Number.isInteger(body.index) || body.index < 0 || body.index > 100) return json(res, 400, { error: 'invalid' });
  const ok = await state.db.moveItem(name.slug, videoId, body.index);
  if (!ok) return json(res, 404, { error: 'missing' });
  return json(res, 200, { ok: true });
}

async function roomAction(state, req, res, ip, raw, action) {
  const name = normalizeSlug(raw);
  if (name.error) return json(res, 404, { error: 'missing' });
  if (!state.db) return json(res, 503, { error: 'down' });
  if (action === 'order') return orderVideo(state, req, res, ip, name.slug);
  if (!state.allow(`mutate:${ip}`, 60, 60 * 1000)) return json(res, 429, { error: 'rate' });
  if (!sessionSlugs(state, req).includes(name.slug)) return json(res, 401, { error: 'owner' });
  if (action === 'clear') {
    await readJson(req);
    const ok = await state.db.clearQueue(name.slug);
    if (!ok) return json(res, 404, { error: 'missing' });
    return json(res, 200, { ok: true });
  }
  if (action === 'delete') {
    await readJson(req);
    const ok = await state.db.deleteRoom(name.slug);
    if (!ok) return json(res, 404, { error: 'missing' });
    const slugs = sessionSlugs(state, req).filter((item) => item !== name.slug);
    return json(res, 200, { ok: true }, cookieHeader(state, req, slugs));
  }
  const body = await readJson(req);
  const ok = await state.db.setFrozen(name.slug, !!body.frozen);
  if (!ok) return json(res, 404, { error: 'missing' });
  return json(res, 200, { ok: true, frozen: !!body.frozen });
}

async function stateJson(state, req, res, raw) {
  const name = normalizeSlug(raw);
  if (name.error) return json(res, 404, { error: 'missing' });
  if (!state.db) return json(res, 503, { error: 'down' });
  const room = await state.db.getRoom(name.slug);
  if (!room) return json(res, 404, { error: 'missing' });
  const owner = sessionSlugs(state, req).includes(name.slug);
  if (owner) await state.db.touch(name.slug, room.ownerSeenAt);
  await ensureDetails(state.db, room);
  return json(res, 200, toClient(room, owner));
}

function needsDetail(item) {
  if (!VIDEO.test(item.videoId || '')) return false;
  const title = item.title || '';
  return !title || title === item.videoId || !(Number(item.seconds) > 0);
}

const detailFills = new Map();

async function fillDetails(db, room) {
  const missing = (room.queue || []).filter(needsDetail);
  if (!missing.length) return;
  const queue = missing.slice();
  const found = [];
  const workers = Array.from({ length: Math.min(2, queue.length) }, async () => {
    while (queue.length) {
      const item = queue.shift();
      const meta = await videoMeta(item.videoId);
      if (meta.missing) continue;
      const title = meta.title && meta.title !== item.videoId ? meta.title : '';
      if (title) {
        item.title = title;
        if (meta.author) item.author = meta.author;
      }
      if (meta.seconds > 0) item.seconds = meta.seconds;
      if (!title && !(meta.seconds > 0)) continue;
      found.push({ videoId: item.videoId, title, author: meta.author || '', seconds: meta.seconds || 0 });
    }
  });
  await Promise.all(workers);
  if (!found.length) return;
  try {
    await db.setMetaMany(room.slug, found);
  } catch { /* a row may already be gone */ }
}

async function ensureDetails(db, room) {
  const slug = room.slug;
  let pending = detailFills.get(slug);
  if (!pending) {
    pending = fillDetails(db, room).finally(() => {
      if (detailFills.get(slug) === pending) detailFills.delete(slug);
    });
    detailFills.set(slug, pending);
  }
  await Promise.race([
    pending,
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);
}

async function roomPage(state, req, res, raw) {
  const name = normalizeSlug(raw);
  const prefix = publicPrefix(req.headers['x-mitedj-prefix']);
  if (name.error) return html(res, 404, noticeHtml('No such room', 'That room does not exist. It may have been deleted, or the name was typed wrong.', prefix));
  if (raw !== name.slug) {
    res.writeHead(302, { ...SECURITY, Location: `${prefix}/${name.slug}`, 'Cache-Control': 'no-store' });
    res.end();
    return;
  }
  if (!state.db) return html(res, 503, noticeHtml('MiteDJ is down', 'The room store is down. Try again in a moment.', prefix));
  const room = await state.db.getRoom(name.slug);
  if (!room) return html(res, 404, noticeHtml('No such room', 'That room does not exist. It may have been deleted, or the name was typed wrong.', prefix));
  if (sessionSlugs(state, req).includes(name.slug)) await state.db.touch(name.slug, room.ownerSeenAt);
  return html(res, 200, roomHtml(name.slug, prefix));
}

async function handle(state, req, res) {
  if (req.method === 'HEAD') {
    const end = res.end.bind(res);
    res.end = () => end();
    req.method = 'GET';
  }
  const pathname = pathnameOf(req);
  if (!pathname) return text(res, 400, 'Bad path');
  if (req.method === 'GET' && pathname === '/healthz') return text(res, 200, 'ok');
  if (req.method === 'GET' && pathname === '/robots.txt') return text(res, 200, 'User-agent: *\nAllow: /\n');
  if (req.method === 'GET' && pathname === '/favicon.ico') {
    const icon = lookupFile('/favicon.png');
    if (icon) return file(res, icon);
  }
  if (req.method === 'GET' && lookupFile(pathname)) return file(res, lookupFile(pathname));
  if (req.method === 'GET' && pathname === '/') return html(res, 200, homeHtml(publicPrefix(req.headers['x-mitedj-prefix'])));
  if (req.method === 'GET' && pathname === '/api/preview') return previewVideo(state, req, res, clientIp(req));

  const orders = pathname.match(/^\/api\/rooms\/([^/]+)\/orders$/);
  if (orders && (req.method === 'POST' || req.method === 'OPTIONS')) {
    if (req.method === 'OPTIONS') return write(res, 204, '', 'text/plain; charset=utf-8', ORDER_CORS);
    const name = normalizeSlug(segment(orders[1]));
    if (name.error) return orderJson(res, 404, { error: 'missing' });
    try {
      return await orderVideo(state, req, res, clientIp(req), name.slug, orderJson);
    } catch (err) {
      return orderJson(res, err.status || 500, { error: err.error || 'down' });
    }
  }

  if (req.method === 'POST') {
    if (!sameOrigin(req)) return json(res, 403, { error: 'origin' });
    const ip = clientIp(req);
    if (pathname === '/api/rooms') return createRoom(state, req, res, ip);
    if (pathname === '/api/enter') return enterRoom(state, req, res, ip);
    const queueDelete = pathname.match(/^\/api\/rooms\/([^/]+)\/queue\/([^/]+)\/delete$/);
    if (queueDelete) return deleteItem(state, req, res, ip, segment(queueDelete[1]), segment(queueDelete[2]));
    const queueMove = pathname.match(/^\/api\/rooms\/([^/]+)\/queue\/([^/]+)\/move$/);
    if (queueMove) return moveItem(state, req, res, ip, segment(queueMove[1]), segment(queueMove[2]));
    const queueWatch = pathname.match(/^\/api\/rooms\/([^/]+)\/queue\/([^/]+)\/watch$/);
    if (queueWatch) return markWatched(state, req, res, ip, segment(queueWatch[1]), segment(queueWatch[2]));
    const queueSeconds = pathname.match(/^\/api\/rooms\/([^/]+)\/queue\/([^/]+)\/seconds$/);
    if (queueSeconds) return saveSeconds(state, req, res, ip, segment(queueSeconds[1]), segment(queueSeconds[2]));
    const queueForget = pathname.match(/^\/api\/rooms\/([^/]+)\/queue\/([^/]+)\/forget$/);
    if (queueForget) return forgetRepeat(state, req, res, ip, segment(queueForget[1]), segment(queueForget[2]));
    const action = pathname.match(/^\/api\/rooms\/([^/]+)\/(delete|freeze|order|clear)$/);
    if (action) return roomAction(state, req, res, ip, segment(action[1]), action[2]);
    return json(res, 404, { error: 'missing' });
  }

  if (req.method === 'GET') {
    const stateMatch = pathname.match(/^\/([^/]+)\/state\.json$/);
    if (stateMatch) return stateJson(state, req, res, segment(stateMatch[1]));
    const roomMatch = pathname.match(/^\/([^/]+)$/);
    if (roomMatch) return roomPage(state, req, res, segment(roomMatch[1]));
  }

  return text(res, 404, 'Not found');
}

async function connectLoop(state, uri) {
  for (;;) {
    try {
      state.db = await connect(uri);
      return;
    } catch (err) {
      state.db = null;
      console.error('database unavailable', err && err.name ? err.name : 'Error');
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
}

function start() {
  const http = require('http');
  const uri = (process.env.MONGO_URI || process.env.MONGODB_URI || '').trim();
  const secret = (process.env.SESSION_SECRET || '').trim();
  if (!uri || secret.length < 16) {
    console.error('MONGO_URI and SESSION_SECRET are required');
    process.exit(1);
  }
  const state = { db: null, secret, allow: createLimiter() };
  const server = http.createServer((req, res) => {
    handle(state, req, res).catch((err) => {
      console.error('request failed', err && err.name ? err.name : 'Error');
      if (!res.headersSent && !res.writableEnded) json(res, err.status || 500, { error: err.error || 'down' });
    });
  });
  server.requestTimeout = 20000;
  server.keepAliveTimeout = 10000;
  server.on('clientError', (_err, socket) => {
    if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
  });
  const port = Number(process.env.PORT) || 10000;
  connectLoop(state, uri);
  const open = () => server.listen(port, '127.0.0.1', () => console.log(`listening ${port}`));
  const wait = setInterval(() => {
    if (!state.db) return;
    clearInterval(wait);
    clearTimeout(giveUp);
    open();
  }, 200);
  const giveUp = setTimeout(() => {
    clearInterval(wait);
    open();
  }, 12000);
}

let workerState = null;
let workerConnect = null;

async function workerReady(env) {
  const uri = String((env && (env.MONGO_URI || env.MONGODB_URI)) || '').trim();
  const secret = String((env && env.SESSION_SECRET) || '').trim();
  if (!workerState) workerState = { db: null, secret: '', allow: createLimiter() };
  if (secret.length >= 16) workerState.secret = secret;
  if (!uri || workerState.secret.length < 16) return workerState;
  if (workerState.db) return workerState;
  if (!workerConnect) {
    workerConnect = connect(uri, { maxPoolSize: 1 }).then((db) => {
      workerState.db = db;
      workerConnect = null;
      return db;
    }).catch((err) => {
      workerConnect = null;
      console.error('database unavailable', err && err.name ? err.name : 'Error');
      throw err;
    });
  }
  try {
    await workerConnect;
  } catch {
    workerState.db = null;
  }
  return workerState;
}

function headerMap(request) {
  const headers = {};
  request.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });
  return headers;
}

function mockRequest(request, body, headers) {
  const url = new URL(request.url);
  const listeners = { data: [], end: [], error: [] };
  let queued = false;
  return {
    method: request.method,
    url: url.pathname + url.search,
    headers,
    socket: { remoteAddress: headers['cf-connecting-ip'] || '' },
    destroy() {},
    on(event, callback) {
      if (!listeners[event]) return;
      listeners[event].push(callback);
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        if (body.length) listeners.data.forEach((fn) => fn(body));
        listeners.end.forEach((fn) => fn());
      });
    },
  };
}

function responseHeaders(headers) {
  const out = new Headers();
  if (!headers) return out;
  for (const [key, value] of Object.entries(headers)) {
    if (value == null) continue;
    if (key.toLowerCase() === 'set-cookie') {
      for (const item of Array.isArray(value) ? value : [value]) out.append('set-cookie', String(item));
      continue;
    }
    out.set(key, String(value));
  }
  return out;
}

async function handleFetch(request, env) {
  const state = await workerReady(env || {});
  const method = request.method;
  const body = method === 'GET' || method === 'HEAD' ? Buffer.alloc(0) : Buffer.from(await request.arrayBuffer());
  const req = mockRequest(request, body, headerMap(request));
  return new Promise((resolve) => {
    let status = 200;
    let headers = {};
    const chunks = [];
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      const payload = Buffer.concat(chunks);
      resolve(new Response(method === 'HEAD' ? null : payload, { status, headers: responseHeaders(headers) }));
    };
    const res = {
      headersSent: false,
      writableEnded: false,
      writeHead(code, extra) {
        status = code;
        headers = extra || {};
        this.headersSent = true;
      },
      end(data) {
        this.writableEnded = true;
        if (data) chunks.push(Buffer.isBuffer(data) ? data : Buffer.from(data));
        finish();
      },
    };
    Promise.resolve(handle(state, req, res)).catch((err) => {
      if (!res.writableEnded) json(res, err.status || 500, { error: err.error || 'down' });
      else finish();
    });
  });
}

if (require.main === module) {
  if (process.env.RENDER === 'true') require('./notice').listen();
  else start();
}

module.exports = { handleFetch, publicPrefix, cookieHeader, sameOrigin };
