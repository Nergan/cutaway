const assert = require('node:assert/strict');
const test = require('node:test');

const { videoMeta } = require('./oembed');

test('two lookups of the same video share one catalog pass', async () => {
  const original = global.fetch;
  let calls = 0;
  global.fetch = async (url) => {
    calls += 1;
    const href = String(url);
    if (href.includes('youtube.com/oembed')) {
      return Response.json({ title: 'Shared title', author_name: 'Shield' });
    }
    if (href.includes('youtubei')) {
      return Response.json({ videoDetails: { title: 'Shared title', author: 'Shield', lengthSeconds: '163' } });
    }
    throw new Error(`unexpected ${href}`);
  };
  try {
    const [first, second] = await Promise.all([
      videoMeta('shareMeta01'),
      videoMeta('shareMeta01'),
    ]);
    assert.equal(first.title, 'Shared title');
    assert.equal(second.seconds, 163);
    assert.equal(calls, 2);
  } finally {
    global.fetch = original;
  }
});

test('a missing video is reported as absent', async () => {
  const original = global.fetch;
  global.fetch = async (url) => {
    const href = String(url);
    if (href.includes('youtube.com/oembed') || href.includes('noembed.com')) {
      return new Response('Bad Request', { status: 400 });
    }
    if (href.includes('youtubei')) {
      return Response.json({ playabilityStatus: { status: 'ERROR', reason: 'This video is unavailable' } });
    }
    throw new Error(`unexpected ${href}`);
  };
  try {
    const meta = await videoMeta('Hlv71qN7NWq');
    assert.equal(meta.missing, true);
  } finally {
    global.fetch = original;
  }
});

test('a refused YouTube catalog still keeps the title from the other one', async () => {
  const original = global.fetch;
  global.fetch = async (url) => {
    const href = String(url);
    if (href.includes('youtube.com/oembed') || href.includes('youtubei')) {
      return new Response('no', { status: 403 });
    }
    if (href.includes('noembed.com')) {
      return Response.json({ title: 'X-BAT: Earth Is Our Runway', author_name: 'Shield' });
    }
    throw new Error(`unexpected ${href}`);
  };
  try {
    const meta = await videoMeta('OnpuNlE3UxU');
    assert.equal(meta.title, 'X-BAT: Earth Is Our Runway');
    assert.equal(meta.author, 'Shield');
  } finally {
    global.fetch = original;
  }
});
