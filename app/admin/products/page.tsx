"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Product } from "@/types";
import { formatPrice } from "@/lib/utils";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/admin/products", { credentials: "include" })
      .then((r) => r.json())
      .then((json) => setProducts(json.data || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  async function handleDelete(id: number) {
    if (!confirm("ลบสินค้านี้?")) return;
    await fetch(`/api/v1/admin/products/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    setProducts((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">สินค้า</h1>
        <Link
          href="/admin/products/new"
          className="aurora-btn-gradient rounded-lg px-4 py-2 text-sm font-medium"
        >
          + เพิ่มสินค้า
        </Link>
      </div>

      {loading ? (
        <p className="aurora-empty">กำลังโหลด...</p>
      ) : products.length === 0 ? (
        <p className="aurora-empty">ยังไม่มีสินค้า</p>
      ) : (
        <div className="aurora-card rounded-xl p-6">
          <table className="w-full text-left text-sm aurora-table">
            <thead>
              <tr>
                <th className="pb-3">ชื่อ</th>
                <th className="pb-3">ราคาเริ่มต้น</th>
                <th className="pb-3">สต็อก</th>
                <th className="pb-3">สถานะ</th>
                <th className="pb-3"></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 font-medium text-white">{p.name}</td>
                  <td className="py-3">
                    {p.skus && p.skus[0]
                      ? `${formatPrice(p.skus[0].price)} บาท`
                      : "-"}
                  </td>
                  <td className="py-3">
                    {p.skus?.reduce((sum, s) => sum + s.stock, 0) || 0}
                  </td>
                  <td className="py-3">
                    {p.is_active ? (
                      <span className="aurora-status-completed inline-block rounded-full px-2.5 py-0.5 text-xs font-medium">
                        พร้อมขาย
                      </span>
                    ) : (
                      <span className="aurora-status-cancelled inline-block rounded-full px-2.5 py-0.5 text-xs font-medium">
                        ปิดขาย
                      </span>
                    )}
                  </td>
                  <td className="py-3">
                    <div className="flex gap-2">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="aurora-link text-sm"
                      >
                        แก้ไข
                      </Link>
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="text-sm text-[#FF3B30] hover:text-[#FF6B60] transition"
                      >
                        ลบ
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
