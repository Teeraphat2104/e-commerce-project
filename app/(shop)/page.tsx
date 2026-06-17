import Link from "next/link";
import { apiGet } from "@/lib/api";
import type { Product, ApiResponse } from "@/types";

async function getProducts() {
  try {
    const res = await fetch("http://localhost:8080/api/v1/products?limit=12", {
      cache: "no-store",
    });
    const json: ApiResponse<Product[]> = await res.json();
    return json.data;
  } catch {
    return [] as Product[];
  }
}

export default async function HomePage() {
  const products = await getProducts();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <section className="mb-12 text-center">
        <h1 className="mb-3 text-4xl font-bold tracking-tight">
          มะขามสดใหม่ ส่งถึงบ้าน
        </h1>
        <p className="text-lg text-zinc-600">
          มะขามเปียก มะขามหวาน และมะขามแปรรูปคัดพิเศษ
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <Link
            key={product.id}
            href={`/products/${product.slug}`}
            className="group rounded-xl border border-zinc-200 p-4 transition hover:border-zinc-400"
          >
            <div className="mb-3 aspect-square rounded-lg bg-zinc-100" />
            <h3 className="font-semibold">{product.name}</h3>
            {product.skus && product.skus[0] && (
              <p className="mt-1 text-sm text-zinc-500">
                เริ่มต้น {product.skus[0].price.toLocaleString()} บาท
              </p>
            )}
          </Link>
        ))}
      </div>

      {products.length === 0 && (
        <p className="py-20 text-center text-zinc-400">
          ยังไม่มีสินค้าในขณะนี้
        </p>
      )}
    </div>
  );
}
