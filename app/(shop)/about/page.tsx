import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "เกี่ยวกับเรา — e-shop",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">เกี่ยวกับเรา</h1>
      <div className="space-y-4 text-zinc-600 leading-relaxed">
        <p>
          e-shop ของเรา คัดสรรวัตถุดิบคุณภาพดีจากสวนในประเทศ ส่งตรงถึงบ้านคุณ
        </p>
        <p>
          มะขามเปียกเนื้อเนียน เหนียวนุ่ม หวานกำลังดี มะขามหวานเนื้อกรุบกรอบ
          และมะขามแปรรูปอีกมากมาย
        </p>
        <p>
          เรามุ่งมั่นที่จะนำเสนอสินค้าคุณภาพดี ในราคาที่เป็นธรรม
        </p>
      </div>
    </div>
  );
}
