import Link from "next/link";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="text-xl font-bold tracking-tight">
            e-shop
          </Link>
          <nav className="flex items-center gap-6 text-sm font-medium text-zinc-600">
            <Link href="/products" className="hover:text-zinc-900">
              สินค้า
            </Link>
            <Link href="/cart" className="hover:text-zinc-900">
              ตะกร้า
            </Link>
            <Link href="/auth/login" className="hover:text-zinc-900">
              เข้าสู่ระบบ
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-zinc-200 bg-zinc-50 py-12">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 text-sm md:grid-cols-4">
          <div>
            <h3 className="mb-3 font-semibold text-zinc-900">e-shop</h3>
            <div className="flex flex-col gap-2 text-zinc-500">
              <Link href="/about" className="hover:text-zinc-900">
                เกี่ยวกับเรา
              </Link>
              <Link href="/contact" className="hover:text-zinc-900">
                ติดต่อเรา
              </Link>
            </div>
          </div>
          <div>
            <h3 className="mb-3 font-semibold text-zinc-900">ช่วยเหลือ</h3>
            <div className="flex flex-col gap-2 text-zinc-500">
              <Link href="/how-to-order" className="hover:text-zinc-900">
                วิธีสั่งซื้อ
              </Link>
              <Link href="/shipping" className="hover:text-zinc-900">
                นโยบายการจัดส่ง
              </Link>
            </div>
          </div>
          <div>
            <h3 className="mb-3 font-semibold text-zinc-900">บัญชี</h3>
            <div className="flex flex-col gap-2 text-zinc-500">
              <Link href="/auth/login" className="hover:text-zinc-900">
                เข้าสู่ระบบ
              </Link>
              <Link href="/account/orders" className="hover:text-zinc-900">
                ประวัติออเดอร์
              </Link>
            </div>
          </div>
          <div>
            <h3 className="mb-3 font-semibold text-zinc-900">ติดต่อ</h3>
            <div className="flex flex-col gap-2 text-zinc-500">
              <p>081-234-5678</p>
              <p>@tamarindshop</p>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-8 max-w-6xl border-t border-zinc-200 px-4 pt-8 text-center text-xs text-zinc-400">
          &copy; {new Date().getFullYear()} e-shop
        </div>
      </footer>
    </>
  );
}
