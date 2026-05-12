import { chromium } from "playwright-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";
import { config } from "./config.js";

chromium.use(StealthPlugin() as never);

export async function withBrowser<T>(fn: (page: import("playwright").Page) => Promise<T>): Promise<T> {
  const browser = await chromium.launch({
    headless: config.PLAYWRIGHT_HEADLESS,
    proxy: config.PROXY_URL ? { server: config.PROXY_URL } : undefined
  });

  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    locale: "en-IN"
  });

  const page = await context.newPage();
  try {
    return await fn(page);
  } finally {
    await browser.close();
  }
}
