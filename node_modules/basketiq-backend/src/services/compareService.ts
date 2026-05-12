import { CartItemInput, ComparePlatformSummary, CompareResponseItem, Product } from "../types/product.js";
import { cosineSimilarity } from "../matching/productMatcher.js";
import { searchAllPlatforms } from "./searchAggregator.js";
import { normalizeProduct } from "../utils/normalize.js";
import { cleanName, extractQuantity } from "../utils/normalize.js";

function bestOption(products: Product[]): string | null {
  if (!products.length) return null;
  return products.reduce((min, current) => (current.price < min.price ? current : min), products[0]).platform;
}

function buildTargetText(item: CartItemInput): string {
  return [item.brand, item.name, item.quantity ?? item.selectedVariant]
    .filter(Boolean)
    .join(" ");
}

function scoreCandidate(item: CartItemInput, product: Product): number {
  const target = cleanName(buildTargetText(item));
  const candidate = cleanName(`${product.brand ?? ""} ${product.name} ${product.quantity}`);
  let score = cosineSimilarity(target, candidate);

  const expectedQuantity = extractQuantity(buildTargetText(item));
  if (expectedQuantity && product.quantity && expectedQuantity === product.quantity) {
    score += 0.12;
  }

  if (item.brand && product.brand && item.brand.toLowerCase() === product.brand.toLowerCase()) {
    score += 0.15;
  }

  return score;
}

function pickBestMatchesForItem(item: CartItemInput, products: Product[]): Product[] {
  const bestPerPlatform = new Map<string, { product: Product; score: number }>();

  for (const product of products) {
    const score = scoreCandidate(item, product);
    const existing = bestPerPlatform.get(product.platform);

    if (!existing || score > existing.score || (score === existing.score && product.price < existing.product.price)) {
      bestPerPlatform.set(product.platform, { product, score });
    }
  }

  return Array.from(bestPerPlatform.values())
    .filter((entry) => entry.score >= 0.35)
    .map((entry) => entry.product);
}

export async function compareCart(cart: CartItemInput[], lat: number, lng: number): Promise<{
  data: CompareResponseItem[];
  platforms: ComparePlatformSummary[];
  rawProducts: Product[];
}> {
  const productSearches = await Promise.all(
    cart.map((item) => searchAllPlatforms(item.name, lat, lng))
  );

  const matchedByItem = cart.map((item, index) => {
    const products = productSearches[index]?.map(normalizeProduct) ?? [];
    const matches = pickBestMatchesForItem(item, products);
    const canonicalName = [item.brand, item.name, item.quantity ?? item.selectedVariant]
      .filter(Boolean)
      .join(" ")
      .trim() || item.name;

    return { item, canonicalName, matches };
  });

  const rawProducts = matchedByItem.flatMap((entry) => entry.matches);

  const data = matchedByItem.map((entry) => ({
    product: entry.canonicalName,
    prices: entry.matches.map((option) => ({
      platform: option.platform,
      price: option.price,
      image: option.image
    })),
    cheapest: bestOption(entry.matches)
  }));

  const platformMap = new Map<string, ComparePlatformSummary>();

  const platformNames = new Set(rawProducts.map((product) => product.platform));

  for (const platform of platformNames) {
    const summary: ComparePlatformSummary = {
      platform,
      total: 0,
      available: true,
      unavailableItems: [],
      deliveryTime: rawProducts.find((product) => product.platform === platform)?.deliveryTime
    };

    for (const entry of matchedByItem) {
      const match = entry.matches.find((product) => product.platform === platform);
      if (match) {
        summary.total += match.price;
      } else {
        summary.available = false;
        summary.unavailableItems.push(entry.canonicalName);
      }
    }

    platformMap.set(platform, summary);
  }

  return {
    data,
    platforms: Array.from(platformMap.values()).sort((a, b) => {
      if (a.available !== b.available) return Number(b.available) - Number(a.available);
      return a.total - b.total;
    }),
    rawProducts
  };
}
