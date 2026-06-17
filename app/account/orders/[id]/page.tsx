"use client";

import { use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiGet<Order>(`/orders/${id}`)
      .then(setOrder)
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center text-zinc-400">
        กำลังโหลด...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center text-zinc-400">
        ไม่พบออเดอร์
      </div>
    );
  }

  const addr = order.address_snapshot;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div ref={printRef}>
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold">ออเดอร์ {order.receipt_no}</h1>
            <p className="mt-1 text-sm text-zinc-500">
              {formatDate(order.created_at)}
            </p>
          </div>
          <span
            className={`rounded-full px-4 py-1 text-sm font-medium ${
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

        {order.status === "pending_payment" && !order.slip_url && (
          <div className="mb-6 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
            กรุณาโอนเงินแล้วอัปโหลดสลิป{" "}
            <button
              onClick={() =>
                router.push(`/checkout/slip?id=${order.id}`)
              }
              className="ml-1 underline"
            >
              อัปโหลดสลิป
            </button>
          </div>
        )}

        <div className="mb-6 rounded-xl border border-zinc-200 p-4">
          <h2 className="mb-2 font-semibold">ที่อยู่จัดส่ง</h2>
          <p className="text-sm text-zinc-600">
            {addr.name} — {addr.phone}<br />
            {addr.line1}
            {addr.district && ` ${addr.district}`}
            {addr.city && ` ${addr.city}`}
            {addr.province && ` ${addr.province}`}
            {addr.zip && ` ${addr.zip}`}
          </p>
        </div>

        <div className="mb-6 rounded-xl border border-zinc-200 p-4">
          <h2 className="mb-3 font-semibold">รายการสินค้า</h2>
          <div className="space-y-2 text-sm">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between">
                <span>
                  {item.sku_label} x{item.quantity}
                </span>
                <span>{formatPrice(item.price * item.quantity)} บาท</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-6 space-y-1 text-sm">
          <div className="flex justify-between">
            <span>รวมสินค้า</span>
            <span>{formatPrice(order.total)} บาท</span>
          </div>
          <div className="flex justify-between">
            <span>ค่าจัดส่ง</span>
            <span>{formatPrice(order.shipping_fee)} บาท</span>
          </div>
          <div className="flex justify-between border-t border-zinc-200 pt-2 text-base font-bold">
            <span>รวมทั้งหมด</span>
            <span>{formatPrice(order.grand_total)} บาท</span>
          </div>
        </div>

        {order.note && (
          <div className="mb-6 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-600">
            หมายเหตุ: {order.note}
          </div>
        )}

        {order.slip_url && (
          <div className="mb-6">
            <h2 className="mb-2 font-semibold">สลิปโอนเงิน</h2>
            <img
              src={order.slip_url}
              alt="สลิป"
              className="max-h-96 rounded-lg border border-zinc-200"
            />
          </div>
        )}
      </div>

      <button
        onClick={() => window.print()}
        className="rounded-lg border border-zinc-300 px-6 py-2 text-sm font-medium transition hover:bg-zinc-100 print:hidden"
      >
        🖨 พิมพ์ใบเสร็จ
      </button>
    </div>
  );
}
