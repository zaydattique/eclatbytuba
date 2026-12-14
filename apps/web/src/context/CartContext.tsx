"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface CartItem {
  id: string;
  productId: string;
  variantId?: string | null;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string | null;
  slug: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity" | "id"> & { quantity?: number }) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  hydrated: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_KEY = "eclat_cart";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(CART_KEY);
      if(stored){const rows=JSON.parse(stored);if(Array.isArray(rows))setItems(rows.filter(i=>i&&typeof i.id==="string"&&typeof i.name==="string"&&typeof i.slug==="string"&&typeof i.productId==="string"&&Number.isFinite(i.price)&&i.price>0&&Number.isInteger(i.quantity)&&i.quantity>0).slice(0,50).map(i=>({...i,quantity:Math.min(20,i.quantity),name:i.slug==="4-rhode-lip-peptide"?"Rhode Lip Peptide Set of 4":i.name.replace(/\s*\(100% Original\)\s*Imported/gi,"").replace(/100%\s+original/gi,"")})));}
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      try{localStorage.setItem(CART_KEY, JSON.stringify(items));}catch{}
    }
  }, [items, hydrated]);

  const addItem = (item: Omit<CartItem, "quantity" | "id"> & { quantity?: number }) => {
    if(!Number.isInteger(item.quantity??1)||(item.quantity??1)<1||(item.quantity??1)>20)return;
    setItems((prev) => {
      const existing = prev.find(
        (i) => i.productId === item.productId && (i.variantId||null) === (item.variantId||null)
      );
      if (existing) {
        return prev.map((i) =>
          i.id === existing.id
            ? { ...i, price:item.price,name:item.name,imageUrl:item.imageUrl, quantity: Math.min(20,i.quantity + (item.quantity || 1)) }
            : i
        );
      }
      if(prev.length>=50)return prev;
      return [
        ...prev,
        {
          ...item,
          id: `${item.productId}-${item.variantId || "default"}-${Date.now()}`,
          quantity: item.quantity || 1,
        },
      ];
    });
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    if(!Number.isInteger(quantity))return;
    if (quantity < 1) {
      removeItem(id);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity:Math.min(20,quantity) } : i))
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateQuantity, clearCart, totalItems, subtotal, hydrated }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
