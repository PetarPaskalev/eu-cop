import { createClient, type RedisClientType } from "redis";

export interface Cache {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  wrap<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T>;
  del(key: string): Promise<void>;
}

export function createCache(o: { url?: string; prefix: string }): Cache {
  let client: RedisClientType | null = null;
  const conn = async () => {
    if (!client) {
      client = createClient({ url: o.url ?? process.env.REDIS_URL ?? "redis://localhost:6379" });
      await client.connect();
    }
    return client;
  };
  const k = (key: string) => `${o.prefix}:${key}`;
  const cache: Cache = {
    async get(key) {
      const raw = await (await conn()).get(k(key));
      return raw ? JSON.parse(raw) : null;
    },
    async set(key, value, ttl) {
      await (await conn()).set(k(key), JSON.stringify(value), { EX: ttl });
    },
    async wrap(key, ttl, load) {
      const hit = await cache.get<Awaited<ReturnType<typeof load>>>(key);
      if (hit !== null) return hit;
      const fresh = await load();
      await cache.set(key, fresh, ttl);
      return fresh;
    },
    async del(key) {
      await (await conn()).del(k(key));
    },
  };
  return cache;
}

export function memoryCache(): Cache {
  const store = new Map<string, { v: unknown; until: number }>();
  const c: Cache = {
    async get(key) {
      const e = store.get(key);
      if (!e || e.until < Date.now()) return null;
      return e.v as never;
    },
    async set(key, v, ttl) {
      store.set(key, { v, until: Date.now() + ttl * 1000 });
    },
    async wrap(key, ttl, load) {
      const hit = await c.get(key);
      if (hit !== null) return hit as never;
      const v = await load();
      await c.set(key, v, ttl);
      return v;
    },
    async del(key) {
      store.delete(key);
    },
  };
  return c;
}
