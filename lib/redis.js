import { Redis } from '@upstash/redis';
let client;
export const redis = new Proxy({}, {
  get(_, prop) {
    client = client || new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
    });
    const v = client[prop];
    return typeof v === 'function' ? v.bind(client) : v;
  },
});
