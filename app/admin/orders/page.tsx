"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/admin/orders", { credentials: "include" })
      .then((r) => r.json())
      .then((json) => setOrders(json.data || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="mb-8 text-2xl font-bold text-white">ออเดอร์ทั้งหมด</h1>

      {loading ? (
        <p className="aurora-empty">กำลังโหลด...</p>
      ) : orders.length === 0 ? (
        <p className="aurora-empty">ยังไม่มีออเดอร์</p>
      ) : (
        <div className="aurora-card rounded-xl p-6">
          <table className="w-full text-left text-sm aurora-table">
            <thead>
              <tr>
                <th className="pb-3">เลขที่</th>
                <th className="pb-3">ลูกค้า</th>
                <th className="pb-3">ยอดรวม</th>
                <th className="pb-3">สลิป</th>
                <th className="pb-3">สถานะ</th>
                <th className="pb-3">วันที่</th>
                <th className="pb-3"></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="py-3 font-medium text-white">{order.receipt_no}</td>
                  <td className="py-3">{order.user?.name || "-"}</td>
                  <td className="py-3">{formatPrice(order.grand_total)}</td>
                  <td className="py-3">
                    {order.slip_url ? (
                      <a
                        href={order.slip_url}
                        target="_blank"
                        className="aurora-link text-sm"
                      >
                        ดูสลิป
                      </a>
                    ) : (
                      <span className="text-[#6B4F8A]">-</span>
                    )}
                  </td>
                  <td className="py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        statusGlow[order.status] || "bg-[#2D1B4E] text-[#8B6EB5]"
                      }`}
                    >
                      {statusLabels[order.status] || order.status}
                    </span>
                  </td>
                  <td className="py-3 text-[#6B4F8A]">
                    {formatDate(order.created_at)}
                  </td>
                  <td className="py-3">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="aurora-link text-sm"
                    >
                      จัดการ
                    </Link>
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
