import { runCollector } from "./collectorUtils.js";
const bigBasketDefinition = {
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
export async function searchProducts(query, lat, lng) {
    return runCollector(bigBasketDefinition, query, lat, lng);
}
export const bigBasketCollector = { platform: "BigBasket", searchProducts };
