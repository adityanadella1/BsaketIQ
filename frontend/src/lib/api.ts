import { CartItem, CompareItem, CompareSummary, Product } from "../types";

async function parseJsonResponse(response: Response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(text.startsWith("<") ? "API returned HTML instead of JSON. Make sure backend dev server is running." : "Invalid API response");
  }
}

export async function searchProducts(query: string, lat: number, lng: number): Promise<Product[]> {
  const params = new URLSearchParams({ q: query, lat: String(lat), lng: String(lng) });
  const response = await fetch(`/api/search?${params.toString()}`);
  if (!response.ok) {
    throw new Error("Search failed");
  }
  const payload = await parseJsonResponse(response);
  return payload.data as Product[];
}

export async function compareCart(cart: CartItem[], lat: number, lng: number): Promise<{
  data: CompareItem[];
  platforms: CompareSummary[];
  cheapestPlatform: string | null;
}> {
  const response = await fetch("/api/compare", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ cart, lat, lng })
  });
  if (!response.ok) {
    throw new Error("Compare failed");
  }
  return parseJsonResponse(response);
}

export async function checkoutCart(cart: CartItem[], lat: number, lng: number, platform?: string): Promise<{ checkoutUrl: string; platform: string }> {
  const response = await fetch("/api/checkout", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ cart, lat, lng, platform })
  });
  if (!response.ok) {
    throw new Error("Checkout failed");
  }
  return parseJsonResponse(response);
}
