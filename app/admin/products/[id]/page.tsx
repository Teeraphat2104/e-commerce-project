"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Product, Category, ApiResponse } from "@/types";

interface SkuForm {
  label: string;
  price: string;
  weight_grams: string;
  stock: string;
}

export default function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const isNew = id === "new";

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [skus, setSkus] = useState<SkuForm[]>([
    { label: "", price: "", weight_grams: "", stock: "" },
  ]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/v1/categories")
      .then((r) => r.json())
      .then((json) => setCategories(json.data || []));

    if (!isNew) {
      fetch(`/api/v1/admin/products/${id}`, { credentials: "include" })
        .then((r) => r.json())
        .then((json) => {
          const p: Product = json.data;
          if (!p) return;
          setName(p.name);
          setCategoryId(p.category_id ? String(p.category_id) : "");
          setDescription(p.description);
          setImages(p.images || []);
          setIsActive(p.is_active);
          if (p.skus && p.skus.length > 0) {
            setSkus(
              p.skus.map((s) => ({
                label: s.label,
                price: String(s.price),
                weight_grams: String(s.weight_grams),
                stock: String(s.stock),
              }))
            );
          }
        });
    }
  }, [id, isNew]);

  function addSku() {
    setSkus((prev) => [
      ...prev,
      { label: "", price: "", weight_grams: "", stock: "" },
    ]);
  }

  function removeSku(i: number) {
    setSkus((prev) => prev.filter((_, idx) => idx !== i));
  }

  function updateSku(i: number, field: keyof SkuForm, value: string) {
    setSkus((prev) => prev.map((s, idx) => (idx === i ? { ...s, [field]: value } : s)));
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/v1/upload?type=products", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const json = await res.json();
      if (json.data?.url) {
        setImages((prev) => [...prev, json.data.url]);
      }
    } catch {
      alert("อัปโหลดรูปไม่สำเร็จ");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const body = {
      name,
      category_id: categoryId ? Number(categoryId) : null,
      description,
      images,
      is_active: isActive,
      skus: skus.map((s) => ({
        label: s.label,
        price: parseFloat(s.price),
        weight_grams: parseInt(s.weight_grams),
        stock: parseInt(s.stock || "0"),
      })),
    };

    try {
      const url = isNew
        ? "/api/v1/admin/products"
        : `/api/v1/admin/products/${id}`;
      const method = isNew ? "POST" : "PUT";

      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const json = await res.json();
        alert(json.message || "เกิดข้อผิดพลาด");
        return;
      }

      router.push("/admin/products");
      router.refresh();
    } catch {
      alert("เกิดข้อผิดพลาด");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="mb-8 text-2xl font-bold text-white">
        {isNew ? "เพิ่มสินค้าใหม่" : "แก้ไขสินค้า"}
      </h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <div className="aurora-card rounded-xl p-6">
          <label className="mb-1 block text-xs uppercase tracking-wider text-[#A78BBF]">ชื่อสินค้า</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="aurora-input w-full rounded-lg px-4 py-2"
          />
        </div>

        <div className="aurora-card rounded-xl p-6">
          <label className="mb-1 block text-xs uppercase tracking-wider text-[#A78BBF]">หมวดหมู่</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="aurora-input w-full rounded-lg px-4 py-2"
          >
            <option value="" className="bg-[#1A0A33]">ไม่มีหมวดหมู่</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id} className="bg-[#1A0A33]">
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="aurora-card rounded-xl p-6">
          <label className="mb-1 block text-xs uppercase tracking-wider text-[#A78BBF]">คำอธิบาย</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="aurora-input w-full rounded-lg px-4 py-2"
          />
        </div>

        <div className="aurora-card rounded-xl p-6">
          <label className="mb-1 block text-xs uppercase tracking-wider text-[#A78BBF]">รูปสินค้า</label>
          <div className="flex flex-wrap gap-2">
            {images.map((url, i) => (
              <div key={i} className="relative h-20 w-20 rounded-lg bg-[#2D1B4E]">
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                  className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF006E] text-xs text-white"
                >
                  ×
                </button>
              </div>
            ))}
            <label className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-lg border border-dashed border-[#3D2670] text-2xl text-[#6B4F8A] hover:border-[#00F0FF]">
              +
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div className="aurora-card rounded-xl p-6">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs uppercase tracking-wider text-[#A78BBF]">ตัวเลือกสินค้า (SKU)</label>
            <button type="button" onClick={addSku} className="aurora-link text-sm underline">
              + เพิ่มขนาด
            </button>
          </div>
          <div className="space-y-3">
            {skus.map((sku, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg border border-[#2D1B4E] bg-[#1A0A33]/60 p-3">
                <div className="grid flex-1 grid-cols-2 gap-2 text-sm">
                  <input
                    placeholder="ชื่อขนาด (เช่น 1 กก.)"
                    value={sku.label}
                    onChange={(e) => updateSku(i, "label", e.target.value)}
                    required
                    className="aurora-input col-span-2 rounded px-3 py-1.5"
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="ราคา"
                    value={sku.price}
                    onChange={(e) => updateSku(i, "price", e.target.value)}
                    required
                    className="aurora-input rounded px-3 py-1.5"
                  />
                  <input
                    type="number"
                    placeholder="น้ำหนัก (กรัม)"
                    value={sku.weight_grams}
                    onChange={(e) => updateSku(i, "weight_grams", e.target.value)}
                    required
                    className="aurora-input rounded px-3 py-1.5"
                  />
                  <input
                    type="number"
                    placeholder="สต็อก"
                    value={sku.stock}
                    onChange={(e) => updateSku(i, "stock", e.target.value)}
                    className="aurora-input rounded px-3 py-1.5"
                  />
                </div>
                {skus.length > 1 && (
                  <button type="button" onClick={() => removeSku(i)} className="text-sm text-[#FF3B30] hover:text-[#FF6B60]">
                    ลบ
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-[#D4C4E8]">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-[#00F0FF]"
          />
          พร้อมขาย
        </label>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="aurora-btn-gradient rounded-lg px-6 py-2.5 font-medium disabled:opacity-50"
          >
            {saving ? "กำลังบันทึก..." : "บันทึก"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="aurora-btn-ghost rounded-lg px-6 py-2.5 font-medium"
          >
            ยกเลิก
          </button>
        </div>
      </form>
    </div>
  );
}
