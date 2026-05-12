import { cacheClient } from "../cache/redis.js";
import { blinkitCollector } from "../collectors/blinkit.service.js";
import { zeptoCollector } from "../collectors/zepto.service.js";
import { instamartCollector } from "../collectors/instamart.service.js";
import { bigBasketCollector } from "../collectors/bigbasket.service.js";
import { jioMartCollector } from "../collectors/jiomart.service.js";
import { Product } from "../types/product.js";
import { config } from "../utils/config.js";
import { logger } from "../utils/logger.js";
import { normalizeProduct } from "../utils/normalize.js";

const collectors = [blinkitCollector, zeptoCollector, instamartCollector, bigBasketCollector, jioMartCollector];

export async function searchAllPlatforms(query: string, lat: number, lng: number): Promise<Product[]> {
  const cacheKey = `search:${query}:${lat}:${lng}`;
  const cached = await cacheClient.get<Product[]>(cacheKey);
  if (cached) return cached;

  const settled = await Promise.allSettled(
    collectors.map(async (collector) => collector.searchProducts(query, lat, lng))
  );

  const products = settled.flatMap((result, index) => {
    if (result.status === "fulfilled") {
      return result.value.map(normalizeProduct);
    }

    logger.error(`${collectors[index]?.platform ?? "unknown"} collector failed: ${String(result.reason)}`);
    return [];
  });

  await cacheClient.set(cacheKey, products, config.CACHE_TTL_SECONDS);
  return products;
}
