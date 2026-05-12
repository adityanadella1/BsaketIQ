import axios from "axios";
import { config } from "./config.js";

const userAgents = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
];

export function randomUserAgent(): string {
  return userAgents[Math.floor(Math.random() * userAgents.length)];
}

export async function delayRandom(min = 180, max = 480): Promise<void> {
  const waitMs = Math.floor(Math.random() * (max - min + 1)) + min;
  await new Promise((resolve) => setTimeout(resolve, waitMs));
}

export async function fetchHtml(url: string, headers: Record<string, string> = {}): Promise<string> {
  const response = await axios.get<string>(url, {
    timeout: config.REQUEST_TIMEOUT_MS,
    proxy: false,
    headers: {
      "user-agent": randomUserAgent(),
      "accept-language": "en-IN,en;q=0.9",
      ...headers
    }
  });

  return response.data;
}
