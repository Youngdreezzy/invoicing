import { Redis } from '@upstash/redis';
let client;
export const redis = new Proxy({}, {
  get(_, prop) {
    client = client || new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
    const v = client[prop];
    return typeof v === 'function' ? v.bind(client) : v;
  },
});
