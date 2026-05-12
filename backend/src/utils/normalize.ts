import { Product } from "../types/product.js";

const stopWords = new Set([
  "fresh",
  "new",
  "best",
  "combo",
  "pack",
  "offer",
  "grocery"
]);

const brandCandidates = [
  "amul",
  "nandini",
  "freedom",
  "aashirvaad",
  "fortune",
  "dettol",
  "dabur",
  "nestle",
  "tata",
  "mother dairy",
  "heritage"
];

export interface ParsedProductName {
  brand?: string;
  name: string;
  quantity: string;
}

export function extractQuantity(raw: string): string {
  const match = raw.match(/(\d+(?:\.\d+)?\s?(?:kg|g|gm|mg|l|lt|ml|pcs|pc|pack|packs))/i);
  return match ? match[1].replace(/\s+/g, "").toUpperCase() : "";
}

export function extractBrand(raw: string): string | undefined {
  const lowered = raw.toLowerCase();
  const found = brandCandidates.find((brand) => lowered.includes(brand));
  if (found) return found.replace(/\b\w/g, (m) => m.toUpperCase());
  const first = raw
    .replace(/[|,()]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .join(" ")
    .trim();
  return first || undefined;
}

export function parseProductName(title: string): ParsedProductName {
  const normalizedTitle = title.replace(/[|,]/g, " ").replace(/\s+/g, " ").trim();
  const quantity = extractQuantity(normalizedTitle);
  const brand = extractBrand(normalizedTitle);

  let name = normalizedTitle;
  if (brand) {
    const brandPattern = new RegExp(`^${brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`, "i");
    name = name.replace(brandPattern, "").trim();
  }
  if (quantity) {
    const quantityPattern = new RegExp(`\\b${quantity.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    name = name.replace(quantityPattern, "").replace(/\s+/g, " ").trim();
  }

  return {
    brand,
    name: name || normalizedTitle,
    quantity
  };
}

export function cleanName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((token) => !stopWords.has(token))
    .filter((token) => !/^\d+(?:\.\d+)?(?:kg|g|gm|l|lt|ml|pcs|pc|pack)?$/i.test(token))
    .join(" ");
}

export function normalizeProduct(product: Product): Product {
  const normalizedTitle = product.name
    .replace(/[|,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const parsed = parseProductName(normalizedTitle);

  return {
    ...product,
    brand: product.brand ?? parsed.brand,
    quantity: product.quantity || parsed.quantity || "NA",
    name: parsed.name || normalizedTitle
  };
}
