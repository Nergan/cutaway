const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeSlug } = require('./slug');

test('accepts a uuid-shaped name and a short custom name', () => {
  assert.deepEqual(normalizeSlug('Room-Name'), { slug: 'room-name' });
  assert.deepEqual(normalizeSlug('a'), { slug: 'a' });
  assert.equal(normalizeSlug('a'.repeat(63)).slug.length, 63);
});

test('rejects names that would collide with the site', () => {
  assert.deepEqual(normalizeSlug(''), { error: 'invalid' });
  assert.deepEqual(normalizeSlug('-room'), { error: 'invalid' });
  assert.deepEqual(normalizeSlug('room-'), { error: 'invalid' });
  assert.deepEqual(normalizeSlug('has space'), { error: 'invalid' });
  assert.deepEqual(normalizeSlug('a'.repeat(64)), { error: 'invalid' });
  assert.deepEqual(normalizeSlug('API'), { error: 'reserved' });
  assert.deepEqual(normalizeSlug('healthz'), { error: 'reserved' });
});
