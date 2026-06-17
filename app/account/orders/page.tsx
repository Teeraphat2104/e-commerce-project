"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/lib/api";
import { formatPrice, formatDate } from "@/lib/utils";
import type { Order } from "@/types";

const statusLabels: Record<string, string> = {
  pending_payment: "รอชำระเงิน",
  confirmed: "ยืนยันแล้ว",
  preparing: "กำลังเตรียม",
  shipped: "จัดส่งแล้ว",
  completed: "สำเร็จ",
  cancelled: "ยกเลิก",
};

export default function OrderListPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet<Order[]>("/orders")
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-8 text-2xl font-bold">ประวัติออเดอร์</h1>

      {loading ? (
        <p className="text-zinc-400">กำลังโหลด...</p>
      ) : orders.length === 0 ? (
        <p className="text-zinc-500">ยังไม่มีออเดอร์</p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/account/orders/${order.id}`}
              className="block rounded-xl border border-zinc-200 p-4 transition hover:border-zinc-400"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm text-zinc-500">
                  {order.receipt_no}
                </span>
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-medium ${
                    order.status === "cancelled"
                      ? "bg-red-100 text-red-700"
                      : order.status === "completed"
                        ? "bg-green-100 text-green-700"
                        : "bg-zinc-100 text-zinc-700"
                  }`}
                >
                  {statusLabels[order.status] || order.status}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-600">
                  {order.items.length} รายการ
                </span>
                <span className="font-semibold">
                  {formatPrice(order.grand_total)} บาท
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                {formatDate(order.created_at)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
