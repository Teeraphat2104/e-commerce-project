"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/utils";
import { apiGet, apiPut, apiDelete } from "@/lib/api";
import type { Cart, ApiResponse } from "@/types";

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadCart() {
    try {
      const data = await apiGet<Cart>("/cart");
      setCart(data);
    } catch {
      setCart(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCart();
  }, []);

  async function handleUpdateQty(itemId: number, qty: number) {
    if (qty < 1) return;
    await apiPut(`/cart/items/${itemId}`, { quantity: qty });
    loadCart();
  }

  async function handleRemove(itemId: number) {
    await apiDelete(`/cart/items/${itemId}`);
    loadCart();
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center text-zinc-400">
        กำลังโหลด...
      </div>
    );
  }

  if (!cart || !cart.items || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="mb-4 text-2xl font-bold">ตะกร้าสินค้า</h1>
        <p className="mb-6 text-zinc-500">ตะกร้าว่าง</p>
        <Link
          href="/products"
          className="inline-block rounded-lg bg-zinc-900 px-6 py-2 text-white"
        >
          ดูสินค้า
        </Link>
      </div>
    );
  }

  const total = cart.items.reduce((sum, item) => {
    if (!item.sku) return sum;
    return sum + item.sku.price * item.quantity;
  }, 0);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-8 text-2xl font-bold">ตะกร้าสินค้า</h1>

      <div className="space-y-4">
        {cart.items.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-4 rounded-xl border border-zinc-200 p-4"
          >
            <div className="h-16 w-16 flex-shrink-0 rounded-lg bg-zinc-100" />
            <div className="flex-1">
              <p className="font-medium">{item.sku?.label || "สินค้า"}</p>
              {item.sku && (
                <p className="text-sm text-zinc-500">
                  {formatPrice(item.sku.price)} บาท
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleUpdateQty(item.id, item.quantity - 1)}
                className="flex h-8 w-8 items-center justify-center rounded border border-zinc-300 hover:bg-zinc-100"
              >
                -
              </button>
              <span className="min-w-[2rem] text-center">{item.quantity}</span>
              <button
                onClick={() => handleUpdateQty(item.id, item.quantity + 1)}
                className="flex h-8 w-8 items-center justify-center rounded border border-zinc-300 hover:bg-zinc-100"
              >
                +
              </button>
            </div>
            {item.sku && (
              <p className="w-20 text-right font-semibold">
                {formatPrice(item.sku.price * item.quantity)} บาท
              </p>
            )}
            <button
              onClick={() => handleRemove(item.id)}
              className="text-sm text-red-500"
            >
              ลบ
            </button>
          </div>
        ))}
      </div>

      <div className="mt-8 border-t border-zinc-200 pt-6">
        <div className="mb-6 flex items-center justify-between text-lg">
          <span className="font-semibold">รวม</span>
          <span className="font-bold">{formatPrice(total)} บาท</span>
        </div>
        <Link
          href="/checkout"
          className="block w-full rounded-lg bg-zinc-900 py-3 text-center font-medium text-white transition hover:bg-zinc-700"
        >
          ดำเนินการสั่งซื้อ
        </Link>
      </div>
    </div>
  );
}
