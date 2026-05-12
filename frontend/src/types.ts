export interface Product {
  id: string;
  name: string;
  brand?: string;
  quantity: string;
  price: number;
  platform: string;
  deliveryTime?: string;
  image?: string;
}

export interface CartItem {
  id: string;
  name: string;
  brand?: string;
  quantity: string;
  selectedVariant?: string;
  image?: string;
}

export interface CompareItem {
  product: string;
  prices: Array<{ platform: string; price: number; image?: string }>;
  cheapest: string | null;
}

export interface CompareSummary {
  platform: string;
  total: number;
  available: boolean;
  unavailableItems: string[];
  deliveryTime?: string;
}
