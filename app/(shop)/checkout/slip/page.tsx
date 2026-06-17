"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function SlipForm() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("id");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !orderId) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`/api/v1/orders/${orderId}/slip`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (!res.ok) throw new Error();
      setDone(true);
    } catch {
      alert("อัปโหลดไม่สำเร็จ");
    } finally {
      setUploading(false);
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="mb-4 text-2xl font-bold">อัปโหลดสลิปเรียบร้อย</h1>
        <p className="mb-6 text-zinc-600">
          รอ admin ตรวจสอบยืนยันการชำระเงิน
        </p>
        <Link
          href={`/account/orders/${orderId}`}
          className="text-zinc-900 underline"
        >
          ดูสถานะออเดอร์
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <h1 className="mb-2 text-2xl font-bold">อัปโหลดสลิปโอนเงิน</h1>
      <p className="mb-8 text-zinc-500">
        โอนเงินตามยอดที่แสดงในออเดอร์ แล้วอัปโหลดสลิปด้านล่าง
      </p>

      <form onSubmit={handleUpload} className="flex flex-col gap-6">
        <label className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed border-zinc-300 p-8 text-center hover:border-zinc-500">
          {file ? (
            <p className="text-sm font-medium">{file.name}</p>
          ) : (
            <>
              <span className="text-3xl text-zinc-400">+</span>
              <span className="text-sm text-zinc-500">
                เลือกรูปสลิปโอนเงิน
              </span>
            </>
          )}
          <input
            type="file"
            accept="image/*"
            required
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="hidden"
          />
        </label>

        <button
          type="submit"
          disabled={uploading || !file}
          className="w-full rounded-lg bg-zinc-900 py-3 font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
        >
          {uploading ? "กำลังอัปโหลด..." : "อัปโหลดสลิป"}
        </button>
      </form>
    </div>
  );
}

export default function SlipUploadPage() {
  return (
    <Suspense>
      <SlipForm />
    </Suspense>
  );
}
