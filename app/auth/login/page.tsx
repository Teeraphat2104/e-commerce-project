"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiPost } from "@/lib/api";
import type { User } from "@/types";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await apiPost<{ user: User }>("/auth/login", {
        email,
        password,
      });
      const params = new URLSearchParams(window.location.search);
      const from = params.get("from");
      if (res.user.role === "admin") {
        router.push("/admin");
      } else {
        router.push(from ?? "/");
      }
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "เกิดข้อผิดพลาด";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="mb-8 text-center text-2xl font-bold">เข้าสู่ระบบ</h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">
            อีเมล
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-4 py-2 focus:border-zinc-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">
            รหัสผ่าน
          </label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-4 py-2 focus:border-zinc-500 focus:outline-none"
          />
        </div>

        {error && (
          <p className="text-sm text-red-600">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
        >
          {loading ? "กำลังเข้า..." : "เข้าสู่ระบบ"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-zinc-500">
        <Link
          href="/auth/forgot-password"
          className="text-zinc-600 underline"
        >
          ลืมรหัสผ่าน?
        </Link>
      </p>

      <p className="mt-6 text-center text-sm text-zinc-500">
        ยังไม่มีบัญชี?{" "}
        <Link href="/auth/register" className="text-zinc-900 underline">
          สมัครสมาชิก
        </Link>
      </p>
    </div>
  );
}
