const assert = require('node:assert/strict');
const test = require('node:test');

const { videoMeta } = require('./oembed');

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
