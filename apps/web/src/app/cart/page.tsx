"use client";

import Link from "next/link";
import {WhatsAppLink} from "@/components/WhatsAppLink";
import {BeautyArt,Bow} from "@/components/BeautyArt";
import { Button } from "@eclat/ui";
import { useCart } from "@/context/CartContext";

export default function CartPage() {
  const { items, removeItem, updateQuantity, subtotal, totalItems } = useCart();

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-8 text-center">
        <Bow className="mx-auto mb-2 w-16"/><BeautyArt className="mx-auto mb-3 w-32"/><h1 className="text-3xl font-semibold text-[#792845]">Your little beauty bag</h1>
        <p className="mt-4 text-[#6B5E62]">A little room for your next favourite.</p>
        <Link href="/products" className="mt-8 inline-block">
          <Button>Find something lovely</Button>
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-3 py-3 sm:px-5 sm:py-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-semibold text-[#2D2A2B]">Your shopping bag</h1><Link href="/products" className="text-sm font-semibold text-[#792845] underline">Continue shopping</Link></div>
      <p className="mt-1 text-sm text-[#6B5E62]">
        {totalItems} item{totalItems !== 1 ? "s" : ""}
      </p>

      <div className="mt-3 space-y-2 rounded-[24px] border border-[#EAD2DA] bg-white p-3 sm:p-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap gap-3 sm:gap-6 border-b border-[#F0D6E0] pb-3"
          >
            <div className="h-20 w-20 sm:h-24 sm:w-24 flex-shrink-0 overflow-hidden rounded-[12px] bg-[#FFE8F0]">
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.imageUrl} alt={item.name} className="h-full w-full object-contain" />
              ) : null}
            </div>
            <div className="flex flex-1 flex-col justify-between">
              <div>
                <Link
                  href={`/products/${item.slug}`}
                  className="font-medium text-[#2D2A2B] hover:text-[#C45C7A]"
                >
                  {item.name}
                </Link>
                <p className="mt-1 text-sm text-[#6B5E62]">
                  PKR {item.price.toLocaleString()}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center overflow-hidden rounded-[12px] border border-[#F0D6E0]">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="px-3 py-1 text-sm text-[#2D2A2B] hover:bg-[#FFF0F5]"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="px-3 py-1 text-sm text-[#2D2A2B] hover:bg-[#FFF0F5]"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="text-sm text-[#6B5E62] hover:text-[#C45C5C]"
                >
                  Remove
                </button>
              </div>
            </div>
            <div className="text-right font-medium text-[#2D2A2B]">
              PKR {(item.price * item.quantity).toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-col items-end gap-2 rounded-[24px] border border-[#EAD2DA] bg-[#FFF8F3] p-3">
        <div className="text-right">
          <p className="text-sm text-[#6B5E62]">Subtotal</p>
          <p className="text-2xl font-semibold text-[#2D2A2B]">
            PKR {subtotal.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#6B5E62]">Standard delivery: Rs 250</p>
        </div>
        <Link href="/checkout">
          <Button size="lg">Continue to delivery →</Button>
        </Link><WhatsAppLink message="Hi Éclat by Tuba! I need help completing my shopping bag." label="Need order help?"/>
      </div>
    </main>
  );
}
