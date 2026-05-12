import { runCollector } from "./collectorUtils.js";
const blinkitDefinition = {
    platform: "Blinkit",
    searchUrl: (query) => `https://blinkit.com/s/?q=${encodeURIComponent(query)}`,
    selectors: {
        card: ["[data-testid='product-card']", "a[href*='/prn/']", "[class*='Product__UpdatedProduct']"],
        name: ["[data-testid='product-name']", "[class*='Product__UpdatedTitle']", "img[alt]"],
        price: ["[data-testid='product-price']", "[class*='Product__UpdatedPrice']", "[class*='Price']"],
        image: ["img"],
        delivery: ["[data-testid='delivery-time']", "[class*='delivery']"],
        addToCart: ["button:has-text('Add')"],
        searchInput: ["input[placeholder*='Search']"]
    }
};
export async function searchProducts(query, lat, lng) {
    return runCollector(blinkitDefinition, query, lat, lng);
}
export const blinkitCollector = { platform: "Blinkit", searchProducts };
