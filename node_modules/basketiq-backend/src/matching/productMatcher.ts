import { Product, ProductGroup } from "../types/product.js";
import { cleanName } from "../utils/normalize.js";

function vectorize(text: string): Map<string, number> {
  const vector = new Map<string, number>();
  for (const token of cleanName(text).split(" ").filter(Boolean)) {
    vector.set(token, (vector.get(token) ?? 0) + 1);
  }
  return vector;
}

export function cosineSimilarity(a: string, b: string): number {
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

  if (!magA || !magB) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export function groupMatchingProducts(products: Product[], threshold = 0.8): ProductGroup[] {
  const groups: ProductGroup[] = [];

  for (const product of products) {
    const existing = groups.find((group) =>
      cosineSimilarity(group.canonicalName, `${product.brand ?? ""} ${product.name} ${product.quantity}`) >= threshold
    );

    if (existing) {
      existing.options.push(product);
      continue;
    }

    groups.push({
      canonicalName: `${product.brand ?? ""} ${product.name} ${product.quantity}`.trim(),
      options: [product]
    });
  }

  return groups;
}
