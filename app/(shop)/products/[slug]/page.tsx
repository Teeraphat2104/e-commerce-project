"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/utils";
import { apiGet, apiPost } from "@/lib/api";
import type { Product, ApiResponse } from "@/types";

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSku, setSelectedSku] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const data = await apiGet<Product>(`/products/${slug}`);
        setProduct(data);
        if (data.skus && data.skus.length > 0) {
          setSelectedSku(data.skus[0].id);
        }
      } catch {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slug]);

  async function handleAddToCart() {
    if (!selectedSku) return;
    setAdding(true);
    try {
      await apiPost("/cart/items", { sku_id: selectedSku, quantity: qty });
      router.push("/cart");
      router.refresh();
    } catch {
      alert("กรุณาเข้าสู่ระบบก่อนเพิ่มสินค้า");
      router.push("/auth/login");
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center text-zinc-400">
        กำลังโหลด...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center text-zinc-400">
        ไม่พบสินค้า
      </div>
    );
  }

  const sku = product.skus?.find((s) => s.id === selectedSku);
  const outOfStock = sku && sku.stock <= 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="aspect-square rounded-xl bg-zinc-100" />
        <div>
          <h1 className="text-2xl font-bold">{product.name}</h1>
          {product.description && (
            <p className="mt-2 text-zinc-600">{product.description}</p>
          )}

          <div className="mt-6 space-y-3">
            {product.skus?.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setSelectedSku(s.id);
                  setQty(1);
                }}
                className={`flex w-full items-center justify-between rounded-lg border p-3 text-left transition ${
                  selectedSku === s.id
                    ? "border-zinc-900 bg-zinc-50"
                    : "border-zinc-200 hover:border-zinc-400"
                }`}
              >
                <div>
                  <p className="font-medium">{s.label}</p>
                  <p className="text-sm text-zinc-500">
                    {s.stock > 0
                      ? `เหลือ ${s.stock} ชิ้น`
                      : "สินค้าหมด"}
                  </p>
                </div>
                <p className="text-lg font-semibold">
                  {formatPrice(s.price)} บาท
                </p>
              </button>
            ))}
          </div>

          {sku && !outOfStock && (
            <div className="mt-6 flex items-center gap-4">
              <div className="flex items-center rounded-lg border border-zinc-300">
                <button
                  onClick={() => setQty(Math.max(1, qty - 1))}
                  className="px-3 py-2 text-lg hover:bg-zinc-100"
                >
                  -
                </button>
                <span className="min-w-[3rem] text-center">{qty}</span>
                <button
                  onClick={() => setQty(Math.min(sku.stock, qty + 1))}
                  className="px-3 py-2 text-lg hover:bg-zinc-100"
                >
                  +
                </button>
              </div>
              <button
                onClick={handleAddToCart}
                disabled={adding}
                className="flex-1 rounded-lg bg-zinc-900 px-6 py-3 font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
              >
                {adding ? "กำลังเพิ่ม..." : "เพิ่มลงตะกร้า"}
              </button>
            </div>
          )}

          {outOfStock && (
            <p className="mt-4 text-sm text-red-500">สินค้าหมด</p>
          )}
        </div>
      </div>
    </div>
  );
}
