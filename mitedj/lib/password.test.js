const test = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword } = require('./password');

test('checks a room password without keeping the text', async () => {
  const encoded = await hashPassword('correct horse battery');
  assert.equal(encoded.includes('correct horse'), false);
  assert.equal(await verifyPassword('correct horse battery', encoded), true);
  assert.equal(await verifyPassword('wrong horse battery', encoded), false);
  assert.equal(await verifyPassword('correct horse battery', 'nope'), false);
});
