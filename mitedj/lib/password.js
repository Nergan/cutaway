const crypto = require('crypto');

const N = 16384;
const r = 8;
const p = 1;

function scrypt(password, salt, length) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, length, { N, r, p, maxmem: 64 * 1024 * 1024 }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, 32);
  return `scrypt$${N}$${r}$${p}$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

async function verifyPassword(password, encoded) {
  const parts = String(encoded || '').split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  if (Number(parts[1]) !== N || Number(parts[2]) !== r || Number(parts[3]) !== p) return false;
  const salt = Buffer.from(parts[4], 'base64url');
  const expected = Buffer.from(parts[5], 'base64url');
  if (salt.length < 16 || expected.length < 16) return false;
  let key;
  try {
    key = await scrypt(password, salt, expected.length);
  } catch {
    return false;
  }
  return crypto.timingSafeEqual(key, expected);
}

module.exports = { hashPassword, verifyPassword };
