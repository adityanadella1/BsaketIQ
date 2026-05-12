import { config } from "../utils/config.js";
import { logger } from "../utils/logger.js";

type CacheEntry = { value: string; expiresAt: number };
type RedisClient = {
  connect(): Promise<void>;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, mode: "EX", ttlSeconds: number): Promise<unknown>;
};

class CacheClient {
  private redis: RedisClient | null = null;
  private memory = new Map<string, CacheEntry>();

  constructor() {
    void this.initializeRedis();
  }

  private async initializeRedis(): Promise<void> {
    if (!config.REDIS_URL) return;

    try {
      const redisModule = await import("ioredis");
      const RedisCtor = (redisModule.default ?? redisModule ?? undefined) as unknown as new (
        url: string,
        options: { lazyConnect: true; maxRetriesPerRequest: number }
      ) => RedisClient;

      this.redis = new RedisCtor(config.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });
      await this.redis.connect();
    } catch (error: unknown) {
      logger.warn(`Redis unavailable, using in-memory cache: ${String(error)}`);
      this.redis = null;
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (this.redis) {
      const value = await this.redis.get(key);
      return value ? (JSON.parse(value) as T) : null;
    }

    const cached = this.memory.get(key);
    if (!cached || cached.expiresAt < Date.now()) {
      this.memory.delete(key);
      return null;
    }
    return JSON.parse(cached.value) as T;
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    const serialized = JSON.stringify(value);
    if (this.redis) {
      await this.redis.set(key, serialized, "EX", ttlSeconds);
      return;
    }

    this.memory.set(key, {
      value: serialized,
      expiresAt: Date.now() + ttlSeconds * 1000
    });
  }
}

export const cacheClient = new CacheClient();
