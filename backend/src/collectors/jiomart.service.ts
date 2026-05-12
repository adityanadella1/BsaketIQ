import { Product } from "../types/product.js";
import { runCollector, type CollectorDefinition } from "./collectorUtils.js";

const jioMartDefinition: CollectorDefinition = {
  platform: "JioMart",
  searchUrl: (query) => `https://www.jiomart.com/search/${encodeURIComponent(query)}`,
  selectors: {
    card: ["[data-testid='product-card']", "[class*='plp-card-container']", "a[href*='/p/']"],
    name: ["[data-testid='product-name']", "[class*='jm-heading-xxs']", "img[alt]"],
    price: ["[data-testid='price-final']", "[class*='jm-heading-xs']"],
    image: ["img"],
    delivery: ["[class*='delivery']", "[class*='eta']"],
    addToCart: ["button:has-text('Add')", "button:has-text('ADD')"],
    searchInput: ["input[placeholder*='Search']"]
  }
};

export async function searchProducts(query: string, lat: number, lng: number): Promise<Product[]> {
  return runCollector(jioMartDefinition, query, lat, lng);
}

export const jioMartCollector = { platform: "JioMart", searchProducts };
