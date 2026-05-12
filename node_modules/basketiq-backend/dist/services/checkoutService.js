import { withBrowser } from "../utils/playwright.js";
import { delayRandom } from "../utils/http.js";
import { logger } from "../utils/logger.js";
import { cleanName, extractQuantity } from "../utils/normalize.js";
const checkoutConfigs = {
    Blinkit: {
        home: "https://blinkit.com/",
        searchInput: ["input[placeholder*='Search']"],
        card: ["[data-testid='product-card']", "a[href*='/prn/']"],
        addButton: ["button:has-text('Add')", "button:has-text('ADD')"],
        cartUrl: "https://blinkit.com/cart"
    },
    Zepto: {
        home: "https://www.zeptonow.com/",
        searchInput: ["input[placeholder*='Search']"],
        card: ["[data-testid='product-card']", "[class*='ProductCard']"],
        addButton: ["button:has-text('Add')", "button:has-text('ADD')"],
        cartUrl: "https://www.zeptonow.com/cart"
    },
    Instamart: {
        home: "https://www.swiggy.com/instamart",
        searchInput: ["input[placeholder*='Search']"],
        card: ["[data-testid='store-item']", "[class*='ProductCard']"],
        addButton: ["button:has-text('ADD')", "button:has-text('Add')"],
        cartUrl: "https://www.swiggy.com/instamart/cart"
    },
    BigBasket: {
        home: "https://www.bigbasket.com/",
        searchInput: ["input[placeholder*='Search']"],
        card: ["[qa='product']", "[class*='SKUDeck']"],
        addButton: ["button:has-text('Add')", "button:has-text('ADD')"],
        cartUrl: "https://www.bigbasket.com/checkout/"
    },
    JioMart: {
        home: "https://www.jiomart.com/",
        searchInput: ["input[placeholder*='Search']"],
        card: ["[data-testid='product-card']", "[class*='plp-card-container']"],
        addButton: ["button:has-text('Add')", "button:has-text('ADD')"],
        cartUrl: "https://www.jiomart.com/checkout/cart"
    }
};
async function firstExisting(page, selectors) {
    for (const selector of selectors) {
        if (await page.locator(selector).count())
            return selector;
    }
    return null;
}
function vectorize(text) {
    const map = new Map();
    for (const token of cleanName(text).split(" ").filter(Boolean)) {
        map.set(token, (map.get(token) ?? 0) + 1);
    }
    return map;
}
function calculateSimilarity(a, b) {
    const va = vectorize(a);
    const vb = vectorize(b);
    const tokens = new Set([...va.keys(), ...vb.keys()]);
    let dot = 0;
    let magA = 0;
    let magB = 0;
    for (const token of tokens) {
        const x = va.get(token) ?? 0;
        const y = vb.get(token) ?? 0;
        dot += x * y;
        magA += x * x;
        magB += y * y;
    }
    if (!magA || !magB)
        return 0;
    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}
function targetDisplayName(item) {
    return [item.brand, item.name, item.quantity ?? item.selectedVariant].filter(Boolean).join(" ").trim();
}
async function findBestMatch(page, cardSelector, targetItem) {
    const cards = page.locator(cardSelector);
    const count = await cards.count();
    const targetText = targetDisplayName(targetItem);
    const expectedBrand = targetItem.brand?.toLowerCase();
    const expectedQuantity = extractQuantity(targetText);
    let bestMatch = null;
    for (let index = 0; index < count; index += 1) {
        const locator = cards.nth(index);
        const text = (await locator.innerText().catch(() => "")).replace(/\s+/g, " ").trim();
        if (!text)
            continue;
        let score = calculateSimilarity(text, targetText);
        if (expectedBrand && text.toLowerCase().includes(expectedBrand)) {
            score += 0.12;
        }
        if (expectedQuantity && text.toUpperCase().includes(expectedQuantity)) {
            score += 0.1;
        }
        if (!bestMatch || score > bestMatch.score) {
            bestMatch = { locator, score };
        }
    }
    return bestMatch && bestMatch.score >= 0.85 ? bestMatch : null;
}
async function waitForCartConfirmation(page, previousText) {
    const cartSignals = [
        "[data-testid='cart-count']",
        "[class*='cart-count']",
        "[class*='CartCount']",
        "[aria-label*='cart']",
        "button:has-text('Added')"
    ];
    try {
        await page.waitForFunction(({ selectors, previous }) => {
            for (const selector of selectors) {
                const node = document.querySelector(selector);
                const text = node?.textContent?.trim() ?? "";
                if (!text)
                    continue;
                if (/added/i.test(text))
                    return true;
                const count = Number(text.replace(/\D/g, ""));
                const previousCount = Number(previous.replace(/\D/g, ""));
                if (!Number.isNaN(count) && count > previousCount)
                    return true;
                if (text !== previous)
                    return true;
            }
            return false;
        }, { selectors: cartSignals, previous: previousText }, { timeout: 5000 });
        return true;
    }
    catch {
        return false;
    }
}
async function clickAddToCart(page, itemCard, selectors) {
    await itemCard.scrollIntoViewIfNeeded();
    await delayRandom(300, 700);
    await itemCard.hover().catch(() => null);
    await delayRandom(300, 800);
    const cartIndicator = page
        .locator("[data-testid='cart-count'], [class*='cart-count'], [class*='CartCount'], [aria-label*='cart']")
        .first();
    const previousText = await cartIndicator.textContent().catch(() => "");
    for (const selector of selectors) {
        const button = itemCard.locator(selector).first();
        if (!(await button.count()))
            continue;
        try {
            await button.waitFor({ state: "visible", timeout: 4000 });
            await button.click({ timeout: 4000 });
            const confirmed = await waitForCartConfirmation(page, previousText ?? "");
            if (confirmed)
                return true;
        }
        catch {
            continue;
        }
    }
    return false;
}
export async function automateCheckout(platform, products, cartItems, lat, lng) {
    const config = checkoutConfigs[platform];
    if (!config) {
        throw new Error(`Unsupported checkout platform: ${platform}`);
    }
    return withBrowser(async (page) => {
        await page.goto(config.home, { waitUntil: "domcontentloaded", timeout: 15000 });
        for (const item of cartItems) {
            try {
                const searchInput = await firstExisting(page, config.searchInput);
                if (!searchInput)
                    continue;
                await page.fill(searchInput, "");
                await delayRandom(300, 600);
                await page.fill(searchInput, targetDisplayName(item) || item.name);
                await page.keyboard.press("Enter");
                await delayRandom(700, 1200);
                const cardSelector = await firstExisting(page, config.card);
                if (!cardSelector)
                    continue;
                await page.waitForSelector(cardSelector, { timeout: 7000 });
                let match = await findBestMatch(page, cardSelector, item);
                if (!match && item.name) {
                    await page.fill(searchInput, "");
                    await delayRandom(300, 500);
                    await page.fill(searchInput, item.name);
                    await page.keyboard.press("Enter");
                    await delayRandom(700, 1200);
                    match = await findBestMatch(page, cardSelector, item);
                }
                if (!match) {
                    logger.warn(`No high-confidence cart match found on ${platform} for ${targetDisplayName(item)}`);
                    continue;
                }
                let added = false;
                for (let attempt = 1; attempt <= 2 && !added; attempt += 1) {
                    added = await clickAddToCart(page, match.locator, config.addButton);
                    if (!added) {
                        await delayRandom(400, 800);
                    }
                }
                if (!added) {
                    logger.warn(`Add to cart did not confirm on ${platform} for ${targetDisplayName(item)}`);
                    continue;
                }
                await delayRandom(300, 800);
            }
            catch (error) {
                logger.warn(`Checkout item failed on ${platform} for ${targetDisplayName(item)}: ${String(error)}`);
            }
        }
        await page.goto(config.cartUrl, { waitUntil: "domcontentloaded", timeout: 15000 }).catch(() => null);
        return { checkoutUrl: page.url() || config.cartUrl, platform };
    });
}
