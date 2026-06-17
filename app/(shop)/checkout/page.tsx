"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/utils";
import { apiGet, apiPost } from "@/lib/api";
import type { Cart, Address, Order } from "@/types";

export default function CheckoutPage() {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    name: "",
    phone: "",
    line1: "",
    district: "",
    city: "",
    province: "",
    zip: "",
    label: "",
  });

  useEffect(() => {
    Promise.all([
      apiGet<Cart>("/cart").then(setCart).catch(() => setCart(null)),
      apiGet<Address[]>("/addresses")
        .then((data) => {
          setAddresses(data);
          if (data.length > 0) setSelectedAddress(data[0].id);
        })
        .catch(() => setAddresses([])),
    ]);
  }, []);

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    try {
      const addr = await apiPost<Address>("/addresses", newAddress);
      setAddresses((prev) => [...prev, addr]);
      setSelectedAddress(addr.id);
      setShowForm(false);
      setNewAddress({
        name: "",
        phone: "",
        line1: "",
        district: "",
        city: "",
        province: "",
        zip: "",
        label: "",
      });
    } catch {
      alert("เพิ่มที่อยู่ไม่สำเร็จ");
    }
  }

  async function handleCheckout() {
    if (!selectedAddress) {
      alert("กรุณาเลือกที่อยู่จัดส่ง");
      return;
    }
    setSubmitting(true);
    try {
      const order = await apiPost<Order>("/orders", {
        address_id: selectedAddress,
        note,
      });
      router.push(`/checkout/slip?id=${order.id}`);
    } catch {
      alert("สั่งซื้อไม่สำเร็จ");
    } finally {
      setSubmitting(false);
    }
  }

  const total =
    cart?.items?.reduce((sum, item) => {
      if (!item.sku) return sum;
      return sum + item.sku.price * item.quantity;
    }, 0) || 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-8 text-2xl font-bold">สั่งซื้อ</h1>

      <div className="mb-8">
        <h2 className="mb-4 text-lg font-semibold">ที่อยู่จัดส่ง</h2>
        {addresses.length > 0 ? (
          <div className="space-y-3">
            {addresses.map((addr) => (
              <label
                key={addr.id}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${
                  selectedAddress === addr.id
                    ? "border-zinc-900 bg-zinc-50"
                    : "border-zinc-200"
                }`}
              >
                <input
                  type="radio"
                  name="address"
                  checked={selectedAddress === addr.id}
                  onChange={() => setSelectedAddress(addr.id)}
                  className="mt-1"
                />
                <div className="text-sm">
                  <p className="font-medium">
                    {addr.name} — {addr.phone}
                  </p>
                  <p className="text-zinc-500">
                    {addr.line1}
                    {addr.district && ` ${addr.district}`}
                    {addr.city && ` ${addr.city}`}
                    {addr.province && ` ${addr.province}`}
                    {addr.zip && ` ${addr.zip}`}
                  </p>
                </div>
              </label>
            ))}
          </div>
        ) : (
          <p className="mb-3 text-sm text-zinc-500">ยังไม่มีที่อยู่</p>
        )}

        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="mt-3 text-sm text-zinc-600 underline"
          >
            + เพิ่มที่อยู่ใหม่
          </button>
        ) : (
          <form
            onSubmit={handleAddAddress}
            className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-zinc-200 p-4 text-sm"
          >
            <input
              placeholder="ชื่อ-นามสกุล"
              required
              value={newAddress.name}
              onChange={(e) =>
                setNewAddress({ ...newAddress, name: e.target.value })
              }
              className="col-span-2 rounded border border-zinc-300 px-3 py-2"
            />
            <input
              placeholder="เบอร์โทร"
              required
              value={newAddress.phone}
              onChange={(e) =>
                setNewAddress({ ...newAddress, phone: e.target.value })
              }
              className="col-span-2 rounded border border-zinc-300 px-3 py-2"
            />
            <input
              placeholder="ที่อยู่"
              required
              value={newAddress.line1}
              onChange={(e) =>
                setNewAddress({ ...newAddress, line1: e.target.value })
              }
              className="col-span-2 rounded border border-zinc-300 px-3 py-2"
            />
            <input
              placeholder="แขวง/ตำบล"
              value={newAddress.district}
              onChange={(e) =>
                setNewAddress({ ...newAddress, district: e.target.value })
              }
              className="rounded border border-zinc-300 px-3 py-2"
            />
            <input
              placeholder="เขต/อำเภอ"
              value={newAddress.city}
              onChange={(e) =>
                setNewAddress({ ...newAddress, city: e.target.value })
              }
              className="rounded border border-zinc-300 px-3 py-2"
            />
            <input
              placeholder="จังหวัด"
              required
              value={newAddress.province}
              onChange={(e) =>
                setNewAddress({ ...newAddress, province: e.target.value })
              }
              className="rounded border border-zinc-300 px-3 py-2"
            />
            <input
              placeholder="รหัสไปรษณีย์"
              value={newAddress.zip}
              onChange={(e) =>
                setNewAddress({ ...newAddress, zip: e.target.value })
              }
              className="rounded border border-zinc-300 px-3 py-2"
            />
            <button
              type="submit"
              className="col-span-2 rounded bg-zinc-900 py-2 text-white"
            >
              เพิ่มที่อยู่
            </button>
          </form>
        )}
      </div>

      <div className="mb-8">
        <h2 className="mb-4 text-lg font-semibold">รายการสินค้า</h2>
        <div className="space-y-3">
          {cart?.items?.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between text-sm"
            >
              <span>
                {item.sku?.label} x{item.quantity}
              </span>
              {item.sku && (
                <span>
                  {formatPrice(item.sku.price * item.quantity)} บาท
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="mb-8">
        <label className="mb-1 block text-sm font-medium">หมายเหตุ</label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className="w-full rounded-lg border border-zinc-300 px-4 py-2 text-sm focus:border-zinc-500 focus:outline-none"
          placeholder="เช่น ฝากใส่ถุงหิ้ว"
        />
      </div>

      <div className="border-t border-zinc-200 pt-6">
        <div className="mb-2 flex justify-between text-sm">
          <span>รวมสินค้า</span>
          <span>{formatPrice(total)} บาท</span>
        </div>
        <div className="mb-4 flex justify-between text-sm">
          <span>ค่าจัดส่ง</span>
          <span>50 บาท</span>
        </div>
        <div className="mb-6 flex justify-between text-lg font-bold">
          <span>รวมทั้งหมด</span>
          <span>{formatPrice(total + 50)} บาท</span>
        </div>
        <button
          onClick={handleCheckout}
          disabled={submitting || !selectedAddress}
          className="w-full rounded-lg bg-zinc-900 py-3 font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
        >
          {submitting ? "กำลังสั่งซื้อ..." : "สั่งซื้อ"}
        </button>
      </div>
    </div>
  );
}
