import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "วิธีสั่งซื้อ — e-shop",
};

export default function HowToOrderPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">วิธีสั่งซื้อ</h1>
      <ol className="list-decimal space-y-4 pl-5 text-zinc-600 leading-relaxed">
        <li>เลือกสินค้าที่ต้องการ และเลือกขนาด (เช่น 1 กก. หรือ 2 กก.)</li>
        <li>กด &quot;เพิ่มลงตะกร้า&quot;</li>
        <li>ไปที่ตะกร้า และกด &quot;ดำเนินการสั่งซื้อ&quot;</li>
        <li>กรอกที่อยู่จัดส่ง หรือเลือกที่อยู่ที่บันทึกไว้</li>
        <li>ตรวจสอบรายการ และกด &quot;สั่งซื้อ&quot;</li>
        <li>โอนเงินตามยอดที่แสดง เข้าบัญชีธนาคารของร้าน</li>
        <li>อัปโหลดสลิปโอนเงินในหน้า &quot;อัปโหลดสลิป&quot;</li>
        <li>รอ admin ตรวจสอบและยืนยันการชำระเงิน</li>
      </ol>
    </div>
  );
}
