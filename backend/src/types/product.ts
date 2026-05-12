export interface Product {
  id: string;
  name: string;
  brand?: string;
  quantity: string;
  price: number;
  platform: string;
  deliveryTime?: string;
  image?: string;
  availability?: boolean;
  sourceUrl?: string;
}

export interface ProductGroup {
  canonicalName: string;
  options: Product[];
}

export interface ComparePlatformSummary {
  platform: string;
  total: number;
  available: boolean;
  unavailableItems: string[];
  deliveryTime?: string;
}

export interface CompareResponseItem {
  product: string;
  prices: Array<{ platform: string; price: number; image?: string }>;
  cheapest: string | null;
}

export interface CartItemInput {
  id?: string;
  name: string;
  brand?: string;
  quantity?: string;
  selectedVariant?: string;
}
