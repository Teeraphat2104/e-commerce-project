"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/admin", label: "ภาพรวม" },
  { href: "/admin/products", label: "สินค้า" },
  { href: "/admin/orders", label: "ออเดอร์" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  }

  return (
    <div className="flex min-h-screen aurora-bg">
      <aside className="aurora-bg-sidebar flex w-56 flex-col border-r border-[#2D1B4E] p-4">
        <Link
          href="/admin"
          className="mb-6 text-lg font-bold tracking-tight aurora-glow-cyan"
        >
          e-shop
        </Link>
        <nav className="flex flex-col gap-2 text-sm font-medium">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-lg px-3 py-2 transition ${
                isActive(item.href)
                  ? "bg-[#2D1B4E] text-white border-r-2 border-[#00F0FF]"
                  : "text-[#8B6EB5] hover:text-white hover:bg-[#2D1B4E]"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/"
            className="mt-4 rounded-lg px-3 py-2 text-xs text-[#6B4F8A] hover:text-[#00F0FF] hover:bg-[#2D1B4E] transition"
          >
            ← กลับหน้าร้าน
          </Link>
        </nav>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
