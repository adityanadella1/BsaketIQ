import * as cheerio from "cheerio";
import { config } from "../utils/config.js";
import { fetchHtml, delayRandom } from "../utils/http.js";
import { normalizeProduct } from "../utils/normalize.js";
import { withBrowser } from "../utils/playwright.js";
import { logger } from "../utils/logger.js";
function firstText($card, selectors) {
    for (const selector of selectors) {
        const value = $card.find(selector).first().text().trim();
        if (value)
            return value;
    }
    return "";
}
function firstAttr($card, selectors, attr = "src") {
    for (const selector of selectors) {
        const value = $card.find(selector).first().attr(attr)?.trim();
        if (value)
            return value;
    }
    return "";
}
function firstImageAttr($card, selectors) {
    for (const selector of selectors) {
        const node = $card.find(selector).first();
        const value = node.attr("src")?.trim() ||
            node.attr("data-src")?.trim() ||
            node.attr("data-srcset")?.split(",")[0]?.trim().split(" ")[0] ||
            node.attr("srcset")?.split(",")[0]?.trim().split(" ")[0];
        if (value)
            return value;
    }
    return "";
}
function parsePrice(raw) {
    const digits = raw.replace(/[^0-9.]/g, "");
    return digits ? Number(digits) : 0;
}
function absolutizeUrl(url, baseUrl) {
    if (!url)
        return "";
    try {
        return new URL(url, baseUrl).toString();
    }
    catch {
        return "";
    }
}
function validImageUrl(url) {
    if (!url)
        return undefined;
    if (!/^https?:\/\//i.test(url))
        return undefined;
    return url;
}
export async function scrapeViaHttp(definition, query, lat, lng) {
    const searchUrl = definition.searchUrl(query, lat, lng);
    const html = await fetchHtml(searchUrl);
    const $ = cheerio.load(html);
    const products = [];
    const cards = definition.selectors.card.flatMap((selector) => $(selector).toArray());
    for (const element of cards.slice(0, config.MAX_RESULTS_PER_PLATFORM)) {
        const $card = $(element);
        const fullName = firstText($card, definition.selectors.name);
        const price = parsePrice(firstText($card, definition.selectors.price));
        if (!fullName || !price)
            continue;
        products.push(normalizeProduct({
            id: `${definition.platform}-${Buffer.from(fullName).toString("base64").slice(0, 12)}`,
            name: fullName,
            quantity: "",
            price,
            platform: definition.platform,
            deliveryTime: firstText($card, definition.selectors.delivery ?? []),
            image: validImageUrl(absolutizeUrl(firstImageAttr($card, definition.selectors.image), searchUrl))
        }));
    }
    if (!products.length) {
        throw new Error(`HTTP extraction produced 0 products for ${definition.platform}`);
    }
    return products;
}
async function pickFirstVisible(page, selectors) {
    for (const selector of selectors) {
        const locator = page.locator(selector).first();
        if (await locator.count())
            return selector;
    }
    return null;
}
export async function scrapeViaPlaywright(definition, query, lat, lng) {
    return withBrowser(async (page) => {
        await page.goto(definition.searchUrl(query, lat, lng), { waitUntil: "domcontentloaded", timeout: config.REQUEST_TIMEOUT_MS });
        await delayRandom();
        const inputSelector = definition.selectors.searchInput
            ? await pickFirstVisible(page, definition.selectors.searchInput)
            : null;
        if (inputSelector) {
            await page.fill(inputSelector, query);
            await page.keyboard.press("Enter");
            await delayRandom(400, 900);
        }
        const cardSelector = await pickFirstVisible(page, definition.selectors.card);
        if (!cardSelector) {
            throw new Error(`Playwright card selector missing for ${definition.platform}`);
        }
        await page.waitForSelector(cardSelector, { timeout: config.REQUEST_TIMEOUT_MS });
        const products = await page.$$eval(cardSelector, (nodes, params) => Array.from(nodes)
            .slice(0, 12)
            .map((node, index) => {
            const pickText = (list = []) => {
                for (const selector of list) {
                    const value = node.querySelector(selector)?.textContent?.trim();
                    if (value)
                        return value;
                }
                return "";
            };
            const pickAttr = (list = []) => {
                for (const selector of list) {
                    const value = node.querySelector(selector)?.getAttribute("src") ||
                        node.querySelector(selector)?.getAttribute("data-src") ||
                        node.querySelector(selector)?.getAttribute("data-srcset")?.split(",")[0]?.trim().split(" ")[0] ||
                        node.querySelector(selector)?.getAttribute("srcset")?.split(",")[0]?.trim().split(" ")[0];
                    if (value)
                        return value;
                }
                return "";
            };
            return {
                id: `${params.platform}-${index}`,
                name: pickText(params.selectors.name),
                quantity: "",
                price: Number(pickText(params.selectors.price).replace(/[^0-9.]/g, "")),
                platform: params.platform,
                deliveryTime: pickText(params.selectors.delivery),
                image: pickAttr(params.selectors.image)
            };
        }), { selectors: definition.selectors, platform: definition.platform });
        const normalized = products
            .filter((product) => product.name && product.price)
            .map((product) => normalizeProduct({
            ...product,
            image: validImageUrl(absolutizeUrl(product.image ?? "", page.url()))
        }));
        if (!normalized.length) {
            throw new Error(`Playwright extraction produced 0 products for ${definition.platform}`);
        }
        return normalized;
    });
}
export async function runCollector(definition, query, lat, lng) {
    try {
        return await scrapeViaHttp(definition, query, lat, lng);
    }
    catch (error) {
        logger.warn(`${definition.platform} HTTP replication failed: ${String(error)}`);
        return scrapeViaPlaywright(definition, query, lat, lng);
    }
}
