export interface PlatformCollector {
  platform: string;
  searchProducts(query: string, lat: number, lng: number): Promise<import("./product.js").Product[]>;
  addToCart?(products: import("./product.js").Product[], lat: number, lng: number): Promise<{ checkoutUrl: string }>;
}
