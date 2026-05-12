import { Product } from "../types/product.js";
import { runCollector, type CollectorDefinition } from "./collectorUtils.js";

const bigBasketDefinition: CollectorDefinition = {
  platform: "BigBasket",
  searchUrl: (query) => `https://www.bigbasket.com/ps/?q=${encodeURIComponent(query)}`,
  selectors: {
    card: ["[qa='product']", "[class*='SKUDeck']", "a[href*='/pd/']"],
    name: ["[qa='product_name']", "[class*='break-words']", "img[alt]"],
    price: ["[qa='price']", "[class*='Pricing']"],
    image: ["img"],
    delivery: ["[class*='delivery']", "[class*='slot']"],
    addToCart: ["button:has-text('Add')", "button:has-text('ADD')"],
    searchInput: ["input[placeholder*='Search']"]
  }
};

export async function searchProducts(query: string, lat: number, lng: number): Promise<Product[]> {
  return runCollector(bigBasketDefinition, query, lat, lng);
}

export const bigBasketCollector = { platform: "BigBasket", searchProducts };
