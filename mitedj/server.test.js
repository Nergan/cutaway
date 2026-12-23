const assert = require('node:assert/strict');
const test = require('node:test');

const { handleFetch, publicPrefix, cookieHeader, sameOrigin } = require('./server');

test('only the site prefix is accepted', () => {
  assert.equal(publicPrefix('/mitedj'), '/mitedj');
  assert.equal(publicPrefix(' https://evil.example '), '');
  assert.equal(publicPrefix('/mitedj/../admin'), '');
  assert.equal(publicPrefix(''), '');
});

test('the home page keeps the public prefix in its base url', async () => {
  const response = await handleFetch(new Request('https://worker.test/', {
    headers: { 'x-mitedj-prefix': '/mitedj' },
  }), {});
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /<base href="\/mitedj\/">/);
  assert.match(html, /src="path\.js"/);
  assert.match(response.headers.get('content-security-policy'), /https:\/\/mitedj\.pages\.dev/);
  assert.equal(response.headers.get('x-frame-options'), null);
});

test('a foreign prefix does not rewrite the home page', async () => {
  const response = await handleFetch(new Request('https://worker.test/', {
    headers: { 'x-mitedj-prefix': 'https://evil.example' },
  }), {});
  const html = await response.text();
  assert.match(html, /<base href="\/">/);
});

test('preview rejects a link that is not one video', async () => {
  const response = await handleFetch(new Request('https://worker.test/api/preview?url=https://www.youtube.com/playlist?list=PLtest'), {});
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'invalid' });
});

test('health answers without a database', async () => {
  const response = await handleFetch(new Request('https://worker.test/healthz'), {});
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'ok');
});

test('owner cookies stay first-party and also work inside the pages frame', () => {
  const cookies = cookieHeader(
    { secret: 'session-secret-for-tests' },
    { headers: { 'x-forwarded-proto': 'https', 'x-mitedj-prefix': '/mitedj' } },
    ['shlapa'],
  );
  assert.equal(cookies.length, 2);
  assert.match(cookies[0], /SameSite=Lax/);
  assert.match(cookies[0], /Path=\/mitedj/);
  assert.match(cookies[0], /Secure/);
  assert.match(cookies[1], /SameSite=None/);
  assert.match(cookies[1], /Secure/);
  assert.match(cookies[1], /Partitioned/);
  assert.match(cookies[1], /Path=\/mitedj/);
});

test('the path script tells the parent frame which room is open', async () => {
  const response = await handleFetch(new Request('https://worker.test/path.js'), {});
  const script = await response.text();
  assert.equal(response.status, 200);
  assert.match(script, /postMessage\(\{ source: 'mitedj', path: path \}/);
});

test('HEAD answers the same pages as GET', async () => {
  const home = await handleFetch(new Request('https://worker.test/', { method: 'HEAD' }), {});
  assert.equal(home.status, 200);
  assert.equal(await home.text(), '');
  const health = await handleFetch(new Request('https://worker.test/healthz', { method: 'HEAD' }), {});
  assert.equal(health.status, 200);
  assert.equal(await health.text(), '');
});

test('a published mirror may post to the queue', () => {
  assert.equal(sameOrigin({ headers: { origin: 'https://nergan.github.io', host: 'nargan-projects.hf.space' } }), true);
  assert.equal(sameOrigin({ headers: { origin: 'https://nargan.tngl.sh', host: 'nargan-projects.hf.space' } }), true);
  assert.equal(sameOrigin({ headers: { origin: 'https://naragan.gitlab.io', host: 'nargan-projects.hf.space' } }), true);
  assert.equal(sameOrigin({ headers: { origin: 'https://evil.example', host: 'nargan-projects.hf.space' } }), false);
});

test('the room script starts on the first unwatched video', async () => {
  const response = await handleFetch(new Request('https://worker.test/room.js'), {});
  const script = await response.text();
  assert.equal(response.status, 200);
  assert.match(script, /function startVideoId\(\)/);
  assert.match(script, /if \(!items\[i\]\.watched\) return items\[i\]\.videoId;/);
  assert.doesNotMatch(script, /videoAfterLastWatched/);
});

test('the room script stores a duration the player already measured', async () => {
  const response = await handleFetch(new Request('https://worker.test/room.js'), {});
  const script = await response.text();
  assert.equal(response.status, 200);
  assert.match(script, /\/seconds'/);
  assert.match(script, /function publishDuration\(/);
});

test('ordering a video hides the preview card', async () => {
  const response = await handleFetch(new Request('https://worker.test/room.js'), {});
  const script = await response.text();
  assert.equal(response.status, 200);
  assert.match(script, /urlInput\.value = '';\s*noteInput\.value = '';\s*hidePreview\(\);/);
});

test('empty queue copy is Nothing queued', async () => {
  const script = await (await handleFetch(new Request('https://worker.test/room.js'), {})).text();
  assert.match(script, /empty\.textContent = skipHold \? 'Pick a video' : 'Nothing queued'/);
  assert.match(script, /if \(!items\.length\) \{\s*skipHold = false;\s*show\(''\);/);
  assert.match(script, /function markQueueLoadFailed\(\)/);
  assert.match(script, /Could not load the queue\./);
});

test('preview and error overlays catch clicks', async () => {
  const response = await handleFetch(new Request('https://worker.test/app.css'), {});
  const css = await response.text();
  assert.equal(response.status, 200);
  assert.match(css, /\.order-float \{[\s\S]*pointer-events: auto;/);
});
