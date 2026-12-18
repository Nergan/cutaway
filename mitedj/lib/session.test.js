const test = require('node:test');
const assert = require('node:assert/strict');
const { issue, read } = require('./session');

test('round-trips the owner session and rejects a bad cookie', () => {
  const secret = 'test-session-secret-value';
  const token = issue(secret, ['room-a', 'room-b']);
  assert.deepEqual(read(secret, token), ['room-a', 'room-b']);
  assert.deepEqual(read('other-session-secret-value', token), []);
  assert.deepEqual(read(secret, `${token.slice(0, -2)}aa`), []);
  assert.deepEqual(read(secret, issue(secret, ['room-a'], Date.now() - 1000)), []);
});
