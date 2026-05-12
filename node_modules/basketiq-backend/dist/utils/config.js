import dotenv from "dotenv";
import { z } from "zod";
dotenv.config();
const envSchema = z.object({
    PORT: z.coerce.number().default(4000),
    REDIS_URL: z.string().optional(),
    CACHE_TTL_SECONDS: z.coerce.number().default(120),
    REQUEST_TIMEOUT_MS: z.coerce.number().default(8000),
    MAX_RESULTS_PER_PLATFORM: z.coerce.number().default(12),
    PLAYWRIGHT_HEADLESS: z
        .string()
        .optional()
        .transform((value) => value !== "false"),
    PROXY_URL: z.string().optional()
});
export const config = envSchema.parse(process.env);
