import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ติดต่อเรา — e-shop",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">ติดต่อเรา</h1>
      <div className="space-y-4 text-zinc-600 leading-relaxed">
        <p>
          <strong className="text-zinc-900">โทรศัพท์:</strong> 081-234-5678
        </p>
        <p>
          <strong className="text-zinc-900">LINE:</strong> @tamarindshop
        </p>
        <p>
          <strong className="text-zinc-900">Facebook:</strong> e-shop
        </p>
        <p>
          <strong className="text-zinc-900">อีเมล:</strong>{" "}
          hello@tamarind.shop
        </p>
      </div>
    </div>
  );
}
