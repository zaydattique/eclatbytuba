"use client";

import React, { createContext, useContext, useEffect, useState, useRef } from "react";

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
  addBatch: (batch: Array<Omit<CartItem,"quantity"|"id">>, expected?:CartItem[]) => boolean;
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
  const itemsRef=useRef<CartItem[]>([]);
  const commitItems=(update:CartItem[]|((previous:CartItem[])=>CartItem[]))=>{
    const next=typeof update==="function"?update(itemsRef.current):update;
    itemsRef.current=next;setItems(next);
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem(CART_KEY);
      if(stored){const rows=JSON.parse(stored);if(Array.isArray(rows))commitItems(rows.filter(i=>i&&typeof i.id==="string"&&typeof i.name==="string"&&typeof i.slug==="string"&&typeof i.productId==="string"&&Number.isFinite(i.price)&&i.price>0&&Number.isInteger(i.quantity)&&i.quantity>0).slice(0,50).map(i=>({...i,quantity:Math.min(20,i.quantity),name:i.slug==="4-rhode-lip-peptide"?"Rhode Lip Peptide Set of 4":i.name.replace(/\s*\(100% Original\)\s*Imported/gi,"").replace(/100%\s+original/gi,"")})));}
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
    commitItems((prev) => {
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

  const addBatch = (batch:Array<Omit<CartItem,"quantity"|"id">>,expected?:CartItem[]) => {
    if(expected&&JSON.stringify(expected)!==JSON.stringify(itemsRef.current))return false;
    if(!hydrated||!batch.length)return false;
    const merge=(prev:CartItem[])=>{
      const next=prev.map(i=>({...i}));
      for(const item of batch){
        const existing=next.find(i=>i.productId===item.productId&&(i.variantId||null)===(item.variantId||null));
        if(existing){if(existing.quantity>=20)return null;existing.quantity++;existing.price=item.price;existing.name=item.name;existing.imageUrl=item.imageUrl;}
        else {if(next.length>=50)return null;next.push({...item,quantity:1,id:crypto.randomUUID()});}
      }
      return next;
    };
    const next=merge(itemsRef.current);if(!next)return false;
    commitItems(next);
    return true;
  };

  const removeItem = (id: string) => {
    commitItems((prev) => prev.filter((i) => i.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    if(!Number.isInteger(quantity))return;
    if (quantity < 1) {
      removeItem(id);
      return;
    }
    commitItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity:Math.min(20,quantity) } : i))
    );
  };

  const clearCart = () => commitItems([]);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, addBatch, addItem, removeItem, updateQuantity, clearCart, totalItems, subtotal, hydrated }}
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
