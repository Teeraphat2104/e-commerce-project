import Link from "next/link";
import type { Product, Category, ApiResponse } from "@/types";
import { formatPrice } from "@/lib/utils";

async function getProducts(): Promise<Product[]> {
  try {
    const res = await fetch("http://localhost:8080/api/v1/products?limit=50", {
      cache: "no-store",
    });
    const json: ApiResponse<Product[]> = await res.json();
    return json.data;
  } catch {
    return [];
  }
}

async function getCategories(): Promise<Category[]> {
  try {
    const res = await fetch("http://localhost:8080/api/v1/categories", {
      cache: "no-store",
    });
    const json: ApiResponse<Category[]> = await res.json();
    return json.data;
  } catch {
    return [];
  }
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; search?: string }>;
}) {
  const [{ category, search }] = await Promise.all([searchParams]);
  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);

  const filtered = products.filter((p) => {
    if (category && p.category_id !== Number(category)) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase()))
      return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-8 text-2xl font-bold">สินค้าทั้งหมด</h1>

      <div className="mb-8 flex flex-wrap gap-2">
        <Link
          href="/products"
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
            !category
              ? "bg-zinc-900 text-white"
              : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
          }`}
        >
          ทั้งหมด
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/products?category=${c.id}`}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              category === String(c.id)
                ? "bg-zinc-900 text-white"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
            }`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((product) => (
          <Link
            key={product.id}
            href={`/products/${product.slug}`}
            className="group rounded-xl border border-zinc-200 p-4 transition hover:border-zinc-400"
          >
            <div className="mb-3 aspect-square rounded-lg bg-zinc-100" />
            <h3 className="font-semibold">{product.name}</h3>
            {product.category && (
              <p className="mt-0.5 text-xs text-zinc-400">
                {product.category.name}
              </p>
            )}
            {product.skus && product.skus[0] && (
              <p className="mt-2 text-sm font-medium">
                {formatPrice(product.skus[0].price)} บาท
              </p>
            )}
          </Link>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="py-20 text-center text-zinc-400">
          ไม่พบสินค้าที่ค้นหา
        </p>
      )}
    </div>
  );
}
