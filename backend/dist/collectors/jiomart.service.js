import { runCollector } from "./collectorUtils.js";
const jioMartDefinition = {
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
export async function searchProducts(query, lat, lng) {
    return runCollector(jioMartDefinition, query, lat, lng);
}
export const jioMartCollector = { platform: "JioMart", searchProducts };
