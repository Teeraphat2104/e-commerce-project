import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "นโยบายการจัดส่ง — e-shop",
};

export default function ShippingPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">นโยบายการจัดส่ง</h1>
      <div className="space-y-4 text-zinc-600 leading-relaxed">
        <h2 className="font-semibold text-zinc-900">ค่าจัดส่ง</h2>
        <p>ค่าจัดส่ง 50 บาทต่อออเดอร์ (Flat rate)</p>
        <p>ฟรีค่าจัดส่งเมื่อสั่งซื้อครบ 500 บาทขึ้นไป</p>

        <h2 className="font-semibold text-zinc-900">ระยะเวลา</h2>
        <p>จัดส่งภายใน 1-3 วันทำการหลังยืนยันการชำระเงิน</p>

        <h2 className="font-semibold text-zinc-900">พื้นที่จัดส่ง</h2>
        <p>จัดส่งทั่วประเทศไทย ผ่านบริษัทขนส่งเอกชน</p>
      </div>
    </div>
  );
}
