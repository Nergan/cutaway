const test = require('node:test');
const assert = require('node:assert/strict');
const { youtubeId } = require('./youtube');

const id = 'dQw4w9WgxcQ';

test('reads a video id from the YouTube link shapes', () => {
  const links = [
    id,
    `https://www.youtube.com/watch?v=${id}`,
    `https://youtube.com/watch?v=${id}&list=PLxxxx&t=12`,
    `https://m.youtube.com/watch?v=${id}`,
    `https://music.youtube.com/watch?v=${id}&feature=share`,
    `https://youtu.be/${id}`,
    `https://youtu.be/${id}?t=43`,
    `https://www.youtube.com/embed/${id}`,
    `https://www.youtube-nocookie.com/embed/${id}?start=10`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/live/${id}?feature=share`,
    `https://www.youtube.com/v/${id}`,
    `https://www.youtube.com/watch/${id}`,
    `https://www.youtube.com/playlist?list=PLxxxx&v=${id}`,
    `https://www.youtube.com/attribution_link?a=1&u=${encodeURIComponent(`/watch?v=${id}&feature=share`)}`,
    `  https://www.youtube.com/watch?v=${id}  `,
  ];
  for (const link of links) assert.equal(youtubeId(link), id, link);
});

test('rejects a playlist that does not point at one video', () => {
  assert.equal(youtubeId('https://www.youtube.com/playlist?list=PLxxxx'), '');
  assert.equal(youtubeId('https://www.youtube.com/watch?list=PLxxxx'), '');
  assert.equal(youtubeId('https://youtu.be/not-an-id'), '');
  assert.equal(youtubeId('https://example.com/watch?v=' + id), '');
  assert.equal(youtubeId('https://www.youtube.com/watch?v=short'), '');
  assert.equal(youtubeId(''), '');
});
