"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

const statusGlow: Record<string, string> = {
  pending_payment: "aurora-status-pending",
  confirmed: "aurora-status-confirmed",
  preparing: "aurora-status-preparing",
  shipped: "aurora-status-shipped",
  completed: "aurora-status-completed",
  cancelled: "aurora-status-cancelled",
};

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadOrder() {
    try {
      const res = await fetch(`/api/v1/admin/orders/${id}`, {
        credentials: "include",
      });
      const json = await res.json();
      setOrder(json.data);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrder();
  }, [id]);

  async function handleStatusChange(newStatus: string) {
    if (!confirm(`เปลี่ยนสถานะเป็น "${statusLabels[newStatus]}"?`)) return;

    try {
      await fetch(`/api/v1/admin/orders/${id}/status`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      loadOrder();
    } catch {
      alert("ไม่สามารถเปลี่ยนสถานะได้");
    }
  }

  async function handleConfirmPayment() {
    if (!confirm("ยืนยันการชำระเงิน?")) return;

    try {
      await fetch(`/api/v1/admin/orders/${id}/confirm`, {
        method: "POST",
        credentials: "include",
      });
      loadOrder();
    } catch {
      alert("ไม่สามารถยืนยันได้");
    }
  }

  if (loading) {
    return (
      <div className="aurora-empty">กำลังโหลด...</div>
    );
  }

  if (!order) {
    return <div className="aurora-empty">ไม่พบออเดอร์</div>;
  }

  const addr = order.address_snapshot;

  return (
    <div>
      <button
        onClick={() => router.back()}
        className="mb-4 text-sm aurora-link"
      >
        ← กลับ
      </button>

      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            ออเดอร์ {order.receipt_no}
          </h1>
          <p className="mt-1 text-sm text-[#6B4F8A]">
            {formatDate(order.created_at)}
          </p>
        </div>
        <span
          className={`inline-block rounded-full px-4 py-1 text-sm font-medium ${
            statusGlow[order.status] || "bg-[#2D1B4E] text-[#8B6EB5]"
          }`}
        >
          {statusLabels[order.status] || order.status}
        </span>
      </div>

      {order.user && (
        <div className="mb-6 aurora-card rounded-xl p-4">
          <h2 className="mb-2 aurora-section-title">ข้อมูลลูกค้า</h2>
          <p className="text-sm text-[#D4C4E8]">
            {order.user.name} — {order.user.phone}
          </p>
          <p className="text-sm text-[#8B6EB5]">{order.user.email}</p>
        </div>
      )}

      <div className="mb-6 aurora-card rounded-xl p-4">
        <h2 className="mb-2 aurora-section-title">ที่อยู่จัดส่ง</h2>
        <p className="text-sm text-[#D4C4E8]">
          {addr.name} — {addr.phone}<br />
          {addr.line1}
          {addr.district && ` ${addr.district}`}
          {addr.city && ` ${addr.city}`}
          {addr.province && ` ${addr.province}`}
          {addr.zip && ` ${addr.zip}`}
        </p>
      </div>

      <div className="mb-6 aurora-card rounded-xl p-4">
        <h2 className="mb-3 aurora-section-title">รายการสินค้า</h2>
        <table className="w-full text-left text-sm aurora-table">
          <thead>
            <tr>
              <th className="pb-2">สินค้า</th>
              <th className="pb-2">ราคา</th>
              <th className="pb-2">จำนวน</th>
              <th className="pb-2">รวม</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, i) => (
              <tr key={i}>
                <td className="py-2 text-[#D4C4E8]">{item.sku_label}</td>
                <td className="py-2 text-[#D4C4E8]">{formatPrice(item.price)}</td>
                <td className="py-2 text-[#D4C4E8]">{item.quantity}</td>
                <td className="py-2 font-medium text-white">
                  {formatPrice(item.price * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mb-6 aurora-card rounded-xl p-4 space-y-1 text-sm">
        <div className="flex justify-between text-[#D4C4E8]">
          <span>รวมสินค้า</span>
          <span>{formatPrice(order.total)} บาท</span>
        </div>
        <div className="flex justify-between text-[#D4C4E8]">
          <span>ค่าจัดส่ง</span>
          <span>{formatPrice(order.shipping_fee)} บาท</span>
        </div>
        <div className="flex justify-between border-t border-[#2D1B4E] pt-2 text-base font-bold text-white">
          <span>รวมทั้งหมด</span>
          <span>{formatPrice(order.grand_total)} บาท</span>
        </div>
      </div>

      {order.note && (
        <div className="mb-6 rounded-lg bg-[#2D1B4E]/60 p-3 text-sm text-[#D4C4E8]">
          หมายเหตุ: {order.note}
        </div>
      )}

      {order.slip_url && (
        <div className="mb-6 aurora-card rounded-xl p-4">
          <h2 className="mb-2 aurora-section-title">สลิปโอนเงิน</h2>
          <img
            src={order.slip_url}
            alt="สลิปโอนเงิน"
            className="max-h-96 rounded-lg border border-[#2D1B4E]"
          />
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {order.status === "pending_payment" && order.slip_url && (
          <button
            onClick={handleConfirmPayment}
            className="aurora-btn-gradient rounded-lg px-6 py-2.5 text-sm font-medium"
          >
            ยืนยันการชำระเงิน
          </button>
        )}

        {order.status === "confirmed" && (
          <button
            onClick={() => handleStatusChange("preparing")}
            className="aurora-btn-gradient rounded-lg px-6 py-2.5 text-sm font-medium"
          >
            กำลังเตรียม
          </button>
        )}

        {order.status === "preparing" && (
          <button
            onClick={() => handleStatusChange("shipped")}
            className="aurora-btn-gradient rounded-lg px-6 py-2.5 text-sm font-medium"
          >
            จัดส่งแล้ว
          </button>
        )}

        {order.status === "shipped" && (
          <button
            onClick={() => handleStatusChange("completed")}
            className="aurora-btn-gradient rounded-lg px-6 py-2.5 text-sm font-medium"
          >
            สำเร็จ
          </button>
        )}

        {(order.status === "pending_payment" || order.status === "confirmed" || order.status === "preparing") && (
          <button
            onClick={() => handleStatusChange("cancelled")}
            className="aurora-btn-ghost rounded-lg px-6 py-2.5 text-sm font-medium"
          >
            ยกเลิกออเดอร์
          </button>
        )}
      </div>
    </div>
  );
}
