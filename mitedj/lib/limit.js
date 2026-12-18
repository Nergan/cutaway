function createLimiter(clock = Date.now) {
  const buckets = new Map();
  return function allow(key, limit, windowMs) {
    const now = clock();
    if (buckets.size > 2000) {
      for (const [name, bucket] of buckets) {
        if (now - bucket.start >= bucket.window) buckets.delete(name);
      }
    }
    let bucket = buckets.get(key);
    if (!bucket || now - bucket.start >= bucket.window) {
      bucket = { start: now, count: 0, window: windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    return bucket.count <= limit;
  };
}

module.exports = { createLimiter };
