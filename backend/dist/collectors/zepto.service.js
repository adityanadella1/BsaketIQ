import { runCollector } from "./collectorUtils.js";
const zeptoDefinition = {
    platform: "Zepto",
    searchUrl: (query) => `https://www.zeptonow.com/search?query=${encodeURIComponent(query)}`,
    selectors: {
        card: ["[data-testid='product-card']", "a[href*='/pn/']", "[class*='ProductCard']"],
        name: ["[data-testid='product-name']", "[class*='ProductName']", "img[alt]"],
        price: ["[data-testid='product-price']", "[class*='Price']"],
        image: ["img"],
        delivery: ["[class*='Eta']", "[class*='Delivery']"],
        addToCart: ["button:has-text('Add')"],
        searchInput: ["input[placeholder*='Search']"]
    }
};
export async function searchProducts(query, lat, lng) {
    return runCollector(zeptoDefinition, query, lat, lng);
}
export const zeptoCollector = { platform: "Zepto", searchProducts };
