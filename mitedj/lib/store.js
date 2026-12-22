const { MongoClient } = require('mongodb');
const { hashPassword, verifyPassword } = require('./password');

const QUEUE_CAP = 100;
const SEEN_CAP = 5000;
const HOUR_MS = 60 * 60 * 1000;

function sixMonthsFrom(date) {
  const expireAt = new Date(date);
  expireAt.setUTCMonth(expireAt.getUTCMonth() + 6);
  return expireAt;
}

async function connect(uri, options = {}) {
  const pool = Number(options.maxPoolSize) > 0 ? Number(options.maxPoolSize) : 5;
  const client = new MongoClient(uri, {
    maxPoolSize: pool,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 5000,
    maxIdleTimeMS: 60000,
  });
  await client.connect();
  const rooms = client.db('mitedj').collection('rooms');
  await rooms.createIndex({ slug: 1 }, { unique: true });
  await rooms.createIndex({ expireAt: 1 }, { expireAfterSeconds: 0 });

  return {
    async createRoom(slug, password) {
      const now = new Date();
      try {
        await rooms.insertOne({
          slug,
          passwordHash: await hashPassword(password),
          createdAt: now,
          ownerSeenAt: now,
          expireAt: sixMonthsFrom(now),
          frozen: false,
          queue: [],
          seen: [],
          watched: [],
        });
        return { ok: true };
      } catch (err) {
        if (err && err.code === 11000) return { ok: false, error: 'taken' };
        throw err;
      }
    },

    async checkPassword(slug, password) {
      const room = await rooms.findOne({ slug }, { projection: { passwordHash: 1 } });
      if (!room) return 'missing';
      if (typeof password !== 'string' || password.length < 1 || password.length > 200) return 'bad';
      return await verifyPassword(password, room.passwordHash) ? 'ok' : 'bad';
    },

    getRoom(slug) {
      return rooms.findOne({ slug }, { projection: { passwordHash: 0, seen: 0, watched: 0 } });
    },

    async touch(slug, ownerSeenAt) {
      const last = ownerSeenAt ? new Date(ownerSeenAt).getTime() : 0;
      if (Date.now() - last < HOUR_MS) return;
      const now = new Date();
      await rooms.updateOne({ slug }, { $set: { ownerSeenAt: now, expireAt: sixMonthsFrom(now) } });
    },

    async order(slug, videoId, note, lookup) {
      const room = await rooms.findOne({ slug }, { projection: { frozen: 1, queue: 1, seen: 1, watched: 1 } });
      if (!room) return { error: 'missing' };
      if (room.frozen) return { error: 'frozen' };
      const queue = room.queue || [];
      if (queue.some((item) => item.videoId === videoId)) return { error: 'duplicate' };
      if (queue.length >= QUEUE_CAP) return { error: 'full' };

      const seen = Array.isArray(room.seen) ? room.seen : [];
      const watched = Array.isArray(room.watched) ? room.watched : [];
      const repeat = seen.includes(videoId);
      const meta = await lookup();
      if (meta.missing) return { error: 'absent' };
      const item = { videoId, title: meta.title || videoId };
      if (meta.author) item.author = meta.author;
      if (meta.seconds > 0) item.seconds = meta.seconds;
      if (note) item.note = note;
      if (repeat) item.repeat = true;
      if (watched.includes(videoId)) item.watched = true;

      const update = { $push: { queue: item } };
      if (!repeat && seen.length < SEEN_CAP) update.$addToSet = { seen: videoId };
      const result = await rooms.updateOne({
        slug,
        frozen: false,
        'queue.videoId': { $ne: videoId },
        $expr: { $lt: [{ $size: { $ifNull: ['$queue', []] } }, QUEUE_CAP] },
      }, update);
      if (result.matchedCount === 1) return { ok: true, repeat };

      const again = await rooms.findOne({ slug }, { projection: { frozen: 1, queue: 1 } });
      if (!again) return { error: 'missing' };
      if (again.frozen) return { error: 'frozen' };
      if ((again.queue || []).length >= QUEUE_CAP) return { error: 'full' };
      return { error: 'duplicate' };
    },

    async removeItem(slug, videoId) {
      const room = await rooms.findOne({ slug }, { projection: { queue: 1, watched: 1 } });
      if (!room) return false;
      const item = (room.queue || []).find((entry) => entry && entry.videoId === videoId);
      const watched = Array.isArray(room.watched) ? room.watched : [];
      const update = { $pull: { queue: { videoId } } };
      if (item && item.watched && !watched.includes(videoId) && watched.length < SEEN_CAP) {
        update.$addToSet = { watched: videoId };
      }
      const result = await rooms.updateOne({ slug }, update);
      return result.matchedCount === 1;
    },

    async clearQueue(slug) {
      const room = await rooms.findOne({ slug }, { projection: { queue: 1, watched: 1 } });
      if (!room) return false;
      const watched = Array.isArray(room.watched) ? room.watched : [];
      const extra = [];
      (room.queue || []).forEach((item) => {
        if (!item || !item.watched || watched.includes(item.videoId) || extra.includes(item.videoId)) return;
        if (watched.length + extra.length >= SEEN_CAP) return;
        extra.push(item.videoId);
      });
      const update = { $set: { queue: [] } };
      if (extra.length) update.$addToSet = { watched: { $each: extra } };
      const result = await rooms.updateOne({ slug }, update);
      return result.matchedCount === 1;
    },

    async markWatched(slug, videoId) {
      const room = await rooms.findOne(
        { slug, 'queue.videoId': videoId },
        { projection: { watched: 1 } },
      );
      if (!room) return false;
      const watched = Array.isArray(room.watched) ? room.watched : [];
      const update = { $set: { 'queue.$.watched': true } };
      if (!watched.includes(videoId) && watched.length < SEEN_CAP) update.$addToSet = { watched: videoId };
      const result = await rooms.updateOne({ slug, 'queue.videoId': videoId }, update);
      return result.matchedCount === 1;
    },

    async forgetRepeat(slug, videoId) {
      const room = await rooms.findOne({ slug }, { projection: { queue: 1 } });
      if (!room) return false;
      let changed = false;
      const queue = (Array.isArray(room.queue) ? room.queue : []).map((item) => {
        if (!item || item.videoId !== videoId || (!item.repeat && !item.watched)) return item;
        const copy = { ...item };
        delete copy.repeat;
        delete copy.watched;
        changed = true;
        return copy;
      });
      if (!changed) return false;
      const result = await rooms.updateOne({ slug }, { $set: { queue }, $pull: { seen: videoId, watched: videoId } });
      return result.matchedCount === 1;
    },

    async moveItem(slug, videoId, index) {
      const room = await rooms.findOne({ slug }, { projection: { queue: 1 } });
      if (!room) return false;
      const queue = Array.isArray(room.queue) ? room.queue.slice() : [];
      const from = queue.findIndex((item) => item.videoId === videoId);
      if (from < 0) return false;
      const [item] = queue.splice(from, 1);
      queue.splice(Math.max(0, Math.min(index, queue.length)), 0, item);
      const result = await rooms.updateOne({ slug }, { $set: { queue } });
      return result.matchedCount === 1;
    },

    async setSeconds(slug, videoId, seconds) {
      const safe = Math.round(Number(seconds));
      if (!(safe > 0) || safe >= 86400) return false;
      const result = await rooms.updateOne(
        {
          slug,
          queue: {
            $elemMatch: {
              videoId,
              $or: [{ seconds: { $exists: false } }, { seconds: { $lte: 0 } }],
            },
          },
        },
        { $set: { 'queue.$.seconds': safe } },
      );
      return result.matchedCount === 1;
    },

    async setMeta(slug, videoId, meta) {
      return this.setMetaMany(slug, [{ videoId, ...meta }]);
    },

    async setMetaMany(slug, updates) {
      const ops = [];
      for (const meta of updates || []) {
        const videoId = meta && meta.videoId;
        if (!videoId) continue;
        const set = {};
        const title = String(meta.title || '').trim();
        if (title && title !== videoId) set['queue.$.title'] = title.slice(0, 140);
        const author = String(meta.author || '').trim();
        if (author) set['queue.$.author'] = author.slice(0, 80);
        const seconds = Math.round(Number(meta.seconds));
        if (seconds > 0 && seconds < 86400) set['queue.$.seconds'] = seconds;
        if (!Object.keys(set).length) continue;
        ops.push({
          updateOne: {
            filter: { slug, 'queue.videoId': videoId },
            update: { $set: set },
          },
        });
      }
      if (!ops.length) return false;
      await rooms.bulkWrite(ops, { ordered: false });
      return true;
    },

    async setFrozen(slug, frozen) {
      const result = await rooms.updateOne({ slug }, { $set: { frozen: !!frozen } });
      return result.matchedCount === 1;
    },

    async deleteRoom(slug) {
      const result = await rooms.deleteOne({ slug });
      return result.deletedCount === 1;
    },
  };
}

module.exports = { connect };
