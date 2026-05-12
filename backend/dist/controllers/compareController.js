import { z } from "zod";
import { searchAllPlatforms } from "../services/searchAggregator.js";
import { compareCart } from "../services/compareService.js";
import { automateCheckout } from "../services/checkoutService.js";
import { logger } from "../utils/logger.js";
const searchSchema = z.object({
    q: z.string().min(1),
    lat: z.coerce.number(),
    lng: z.coerce.number()
});
const compareQuerySchema = z.object({
    query: z.string().min(1),
    lat: z.coerce.number(),
    lng: z.coerce.number()
});
const compareSchema = z.object({
    lat: z.number(),
    lng: z.number(),
    cart: z.array(z.object({
        id: z.string().optional(),
        name: z.string().min(1),
        brand: z.string().optional(),
        quantity: z.string().optional(),
        selectedVariant: z.string().optional()
    }))
});
export async function searchController(req, res) {
    try {
        const parsed = searchSchema.safeParse(req.query);
        if (!parsed.success) {
            res.status(400).json({ success: false, error: parsed.error.flatten() });
            return;
        }
        const { q, lat, lng } = parsed.data;
        const products = await searchAllPlatforms(q, lat, lng);
        res.json({ success: true, data: products });
    }
    catch (error) {
        logger.error(`Search controller failed: ${String(error)}`);
        res.status(500).json({ success: false, error: "Search failed" });
    }
}
export async function compareQueryController(req, res) {
    try {
        const parsed = compareQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            res.status(400).json({ success: false, error: parsed.error.flatten() });
            return;
        }
        const result = await compareCart([{ name: parsed.data.query }], parsed.data.lat, parsed.data.lng);
        res.json({
            success: true,
            data: result.data,
            platforms: result.platforms,
            cheapestPlatform: result.platforms[0]?.platform ?? null
        });
    }
    catch (error) {
        logger.error(`Compare query controller failed: ${String(error)}`);
        res.status(500).json({ success: false, error: "Compare failed" });
    }
}
export async function compareController(req, res) {
    try {
        const parsed = compareSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ success: false, error: parsed.error.flatten() });
            return;
        }
        const result = await compareCart(parsed.data.cart, parsed.data.lat, parsed.data.lng);
        res.json({
            success: true,
            data: result.data,
            platforms: result.platforms,
            cheapestPlatform: result.platforms[0]?.platform ?? null
        });
    }
    catch (error) {
        logger.error(`Compare controller failed: ${String(error)}`);
        res.status(500).json({ success: false, error: "Compare failed" });
    }
}
export async function checkoutController(req, res) {
    try {
        const parsed = compareSchema.extend({ platform: z.string().optional() }).safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ success: false, error: parsed.error.flatten() });
            return;
        }
        const result = await compareCart(parsed.data.cart, parsed.data.lat, parsed.data.lng);
        const selectedPlatform = parsed.data.platform ?? result.platforms[0]?.platform;
        if (!selectedPlatform) {
            res.status(400).json({ success: false, error: "No platform available for checkout" });
            return;
        }
        const platformProducts = result.rawProducts.filter((product) => product.platform === selectedPlatform);
        const checkout = await automateCheckout(selectedPlatform, platformProducts, parsed.data.cart, parsed.data.lat, parsed.data.lng);
        res.json({ success: true, ...checkout });
    }
    catch (error) {
        logger.error(`Checkout controller failed: ${String(error)}`);
        res.status(500).json({ success: false, error: "Checkout automation failed" });
    }
}
