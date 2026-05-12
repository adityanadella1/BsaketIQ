import { Product } from "../types/product.js";
import { runCollector, type CollectorDefinition } from "./collectorUtils.js";

const instamartDefinition: CollectorDefinition = {
  platform: "Instamart",
  searchUrl: (query) => `https://www.swiggy.com/instamart/search?custom_back=true&query=${encodeURIComponent(query)}`,
  selectors: {
    card: ["[data-testid='store-item']", "[class*='ProductCard']", "a[href*='/item/']"],
    name: ["[data-testid='item-name']", "[class*='ItemName']", "img[alt]"],
    price: ["[data-testid='item-price']", "[class*='Price']"],
    image: ["img"],
    delivery: ["[class*='Eta']", "[class*='Delivery']"],
    addToCart: ["button:has-text('ADD')", "button:has-text('Add')"],
    searchInput: ["input[placeholder*='Search']"]
  }
};

export async function searchProducts(query: string, lat: number, lng: number): Promise<Product[]> {
  return runCollector(instamartDefinition, query, lat, lng);
}

export const instamartCollector = { platform: "Instamart", searchProducts };
