const assert = require('node:assert/strict');
const test = require('node:test');

const { handleFetch, publicPrefix } = require('./server');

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
