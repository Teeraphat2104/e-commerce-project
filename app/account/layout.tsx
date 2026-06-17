import Link from "next/link";

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[80vh] max-w-6xl gap-8 px-4 py-8">
      <aside className="hidden w-48 flex-shrink-0 md:block">
        <nav className="flex flex-col gap-2 text-sm font-medium text-zinc-600">
          <Link
            href="/account/orders"
            className="rounded-lg px-3 py-2 hover:bg-zinc-100"
          >
            ประวัติออเดอร์
          </Link>
          <Link
            href="/"
            className="mt-4 rounded-lg px-3 py-2 text-xs text-zinc-400 hover:bg-zinc-100"
          >
            ← หน้าร้าน
          </Link>
        </nav>
      </aside>
      <main className="flex-1">{children}</main>
    </div>
  );
}
