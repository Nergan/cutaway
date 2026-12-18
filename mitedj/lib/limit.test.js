const test = require('node:test');
const assert = require('node:assert/strict');
const { createLimiter } = require('./limit');

test('stops a burst and opens the window again', () => {
  let now = 0;
  const allow = createLimiter(() => now);
  assert.equal(allow('order', 2, 1000), true);
  assert.equal(allow('order', 2, 1000), true);
  assert.equal(allow('order', 2, 1000), false);
  now = 1000;
  assert.equal(allow('order', 2, 1000), true);
});
