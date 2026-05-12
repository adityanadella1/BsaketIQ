import { config } from "../utils/config.js";
import { logger } from "../utils/logger.js";
class CacheClient {
    redis = null;
    memory = new Map();
    constructor() {
        void this.initializeRedis();
    }
    async initializeRedis() {
        if (!config.REDIS_URL)
            return;
        try {
            const redisModule = await import("ioredis");
            const RedisCtor = (redisModule.default ?? redisModule ?? undefined);
            this.redis = new RedisCtor(config.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });
            await this.redis.connect();
        }
        catch (error) {
            logger.warn(`Redis unavailable, using in-memory cache: ${String(error)}`);
            this.redis = null;
        }
    }
    async get(key) {
        if (this.redis) {
            const value = await this.redis.get(key);
            return value ? JSON.parse(value) : null;
        }
        const cached = this.memory.get(key);
        if (!cached || cached.expiresAt < Date.now()) {
            this.memory.delete(key);
            return null;
        }
        return JSON.parse(cached.value);
    }
    async set(key, value, ttlSeconds) {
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
