import React, { createContext, useContext, useState } from "react";
import { CartItem, Product } from "../types";

interface CartContextValue {
  cart: CartItem[];
  addToCart: (product: Product) => void;
  addCustomItem: (name: string, quantity: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);

  const addToCart = (product: Product) => {
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) return current;
      return [
        ...current,
        {
          id: product.id,
          name: product.name,
          brand: product.brand,
          quantity: product.quantity,
          selectedVariant: product.quantity,
          image: product.image
        }
      ];
    });
  };

  const addCustomItem = (name: string, quantity: number) => {
    const cleanName = name.trim();
    if (!cleanName) return;

    setCart((current) => {
      const existing = current.find((item) => item.id === `custom-${cleanName.toLowerCase()}`);
      if (existing) {
        const nextQty = (Number(existing.quantity) || 1) + quantity;
        return current.map((item) =>
          item.id === existing.id
            ? {
                ...item,
                quantity: String(nextQty),
                selectedVariant: `${nextQty} pcs`
              }
            : item
        );
      }

      return [
        ...current,
        {
          id: `custom-${cleanName.toLowerCase()}`,
          name: cleanName,
          quantity: String(quantity),
          selectedVariant: `${quantity} pcs`
        }
      ];
    });
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        addCustomItem,
        removeFromCart: (id) => setCart((current) => current.filter((item) => item.id !== id)),
        clearCart: () => setCart([])
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used within CartProvider");
  return value;
}
