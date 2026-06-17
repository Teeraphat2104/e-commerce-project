"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPrice, formatDate } from "@/lib/utils";

interface DashboardStats {
  total_products: number;
  active_products: number;
  total_orders: number;
  pending_orders: number;
  revenue: number;
  revenue_today: number;
  orders_today: number;
  orders_by_status: Record<string, number>;
  recent_orders: {
    id: number;
    receipt_no: string;
    customer: string;
    grand_total: number;
    status: string;
    created_at: string;
  }[];
  low_stock: {
    id: number;
    product_name: string;
    label: string;
    stock: number;
  }[];
  orders_by_day: { date: string; count: number }[];
  revenue_by_day: { date: string; revenue: number }[];
}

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

const statusBarClass: Record<string, string> = {
  pending_payment: "aurora-bar-amber",
  confirmed: "aurora-bar-cyan",
  preparing: "aurora-bar-violet",
  shipped: "aurora-bar-violet",
  completed: "aurora-bar-green",
  cancelled: "aurora-bar-magenta",
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/v1/admin/stats", { credentials: "include" })
      .then((r) => r.json())
      .then((json) => {
        if (json.data) setStats(json.data);
        else setError(true);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-[#8B6EB5]">กำลังโหลด...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-[#8B6EB5]">ไม่สามารถโหลดข้อมูลได้</p>
      </div>
    );
  }

  const maxOrderCount = Math.max(...Object.values(stats.orders_by_status), 1);
  const maxDayCount = Math.max(...stats.orders_by_day.map((d) => d.count), 1);
  const maxDayRevenue = Math.max(...stats.revenue_by_day.map((d) => d.revenue), 1);
  const dayLabels = stats.orders_by_day.map((d) => {
    const [y, m, day] = d.date.split("-");
    return `${parseInt(day)}/${m}`;
  });

  return (
    <div>
      <h1 className="mb-8 text-2xl font-bold text-white">ภาพรวม</h1>

      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        <MetricCard
          label="สินค้าทั้งหมด"
          value={stats.total_products}
          sub={`ขายอยู่ ${stats.active_products} รายการ`}
          glow="aurora-glow-cyan"
        />
        <MetricCard
          label="ออเดอร์วันนี้"
          value={stats.orders_today}
          sub={stats.orders_today > 0 ? `รอชำระ ${stats.pending_orders}` : "ไม่มีออเดอร์"}
          glow="aurora-glow-magenta"
        />
        <MetricCard
          label="รอชำระเงิน"
          value={stats.pending_orders}
          sub="pending_payment"
          glow="aurora-glow-violet"
        />
        <MetricCard
          label="รายได้ทั้งหมด"
          value={`${formatPrice(stats.revenue)}`}
          sub="จากออเดอร์สำเร็จ"
          glow="aurora-glow-cyan"
        />
        <MetricCard
          label="รายได้วันนี้"
          value={`${formatPrice(stats.revenue_today)}`}
          sub={stats.revenue_today > 0 ? " completed" : "0 บาท"}
          glow="aurora-glow-magenta"
        />
      </div>

      <div className="mb-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="aurora-card rounded-xl p-6">
          <h2 className="mb-4 aurora-section-title">สถานะออเดอร์</h2>
          <div className="space-y-3">
            {Object.entries(stats.orders_by_status).map(([status, count]) => {
              const pct = maxOrderCount > 0 ? (count / maxOrderCount) * 100 : 0;
              return (
                <div key={status}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-[#A78BBF]">{statusLabels[status] || status}</span>
                    <span className="font-medium text-white">{count}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#2D1B4E]">
                    <div
                      className={`h-2 rounded-full transition-all ${statusBarClass[status] || "bg-[#6B4F8A]"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="aurora-card rounded-xl p-6">
          <h2 className="mb-4 aurora-section-title">ออเดอร์ 7 วันล่าสุด</h2>
          <div className="flex items-end gap-2" style={{ height: 120 }}>
            {stats.orders_by_day.map((d, i) => {
              const pct = maxDayCount > 0 ? (d.count / maxDayCount) * 100 : 0;
              return (
                <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-xs font-medium text-[#A78BBF]">{d.count}</span>
                  <div
                    className="w-full rounded-t-md aurora-bar-cyan"
                    style={{ height: `${Math.max(pct, 4)}%` }}
                  />
                  <span className="text-xs text-[#6B4F8A]">{dayLabels[i]}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mb-8 aurora-card rounded-xl p-6">
        <h2 className="mb-4 aurora-section-title">รายได้ 7 วันล่าสุด</h2>
        <div className="flex items-end gap-2" style={{ height: 120 }}>
          {stats.revenue_by_day.map((d, i) => {
            const pct = maxDayRevenue > 0 ? (d.revenue / maxDayRevenue) * 100 : 0;
            return (
              <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-xs font-medium text-[#A78BBF]">
                  {formatPrice(d.revenue)}
                </span>
                <div
                  className="w-full rounded-t-md aurora-bar-magenta"
                  style={{ height: `${Math.max(pct, 4)}%` }}
                />
                <span className="text-xs text-[#6B4F8A]">{dayLabels[i]}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mb-8 aurora-card rounded-xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="aurora-section-title">ออเดอร์ล่าสุด</h2>
          <Link href="/admin/orders" className="aurora-link text-sm">
            ดูทั้งหมด →
          </Link>
        </div>
        {stats.recent_orders.length === 0 ? (
          <p className="aurora-empty text-sm">ยังไม่มีออเดอร์</p>
        ) : (
          <table className="w-full text-left text-sm aurora-table">
            <thead>
              <tr className="border-[#2D1B4E]">
                <th className="pb-2">เลขที่</th>
                <th className="pb-2">ลูกค้า</th>
                <th className="pb-2">ยอดรวม</th>
                <th className="pb-2">สถานะ</th>
                <th className="pb-2">วันที่</th>
                <th className="pb-2"></th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_orders.map((o) => (
                <tr key={o.id} className="border-[#2D1B4E]">
                  <td className="py-2 font-medium text-white">{o.receipt_no}</td>
                  <td className="py-2">{o.customer || "-"}</td>
                  <td className="py-2">{formatPrice(o.grand_total)}</td>
                  <td className="py-2">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        statusGlow[o.status] || "bg-[#2D1B4E] text-[#8B6EB5]"
                      }`}
                    >
                      {statusLabels[o.status] || o.status}
                    </span>
                  </td>
                  <td className="py-2 text-[#6B4F8A]">
                    {formatDate(o.created_at)}
                  </td>
                  <td className="py-2">
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="aurora-link text-sm"
                    >
                      จัดการ
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {stats.low_stock.length > 0 && (
        <div className="aurora-card rounded-xl border-[#FF006E]/30 p-6">
          <h2 className="mb-3 font-semibold text-[#FFB800] aurora-glow-amber">
            สินค้าใกล้หมด (เหลือน้อยกว่า 5)
          </h2>
          <div className="space-y-2">
            {stats.low_stock.map((s) => (
              <div key={s.id} className="flex items-center justify-between text-sm">
                <span className="text-[#D4C4E8]">
                  {s.product_name} — {s.label}
                </span>
                <span className="font-semibold text-[#FFB800]">
                  เหลือ {s.stock}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
  glow,
}: {
  label: string;
  value: string | number;
  sub?: string;
  glow: string;
}) {
  return (
    <div className="aurora-card rounded-xl p-5 cursor-default">
      <p className="text-xs uppercase tracking-wider text-[#A78BBF]">{label}</p>
      <p className={`mt-1 text-4xl font-bold text-white ${glow}`}>
        {value}
      </p>
      {sub && (
        <p className="mt-0.5 text-xs text-[#6B4F8A]">{sub}</p>
      )}
    </div>
  );
}
