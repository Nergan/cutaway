const crypto = require('crypto');

const MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;

function issue(secret, slugs, expiresAt = Date.now() + MAX_AGE_MS) {
  const payload = Buffer.from(JSON.stringify({ s: slugs.slice(-40), e: expiresAt })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function read(secret, token) {
  if (typeof token !== 'string') return [];
  const dot = token.indexOf('.');
  if (dot <= 0) return [];
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const left = Buffer.from(sig);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !crypto.timingSafeEqual(left, right)) return [];
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || typeof data.e !== 'number' || data.e < Date.now() || !Array.isArray(data.s)) return [];
    return data.s.filter((slug) => typeof slug === 'string').slice(-40);
  } catch {
    return [];
  }
}

module.exports = { issue, read };
