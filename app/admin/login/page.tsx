import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { AdminLoginForm } from "@/components/admin/login-form";

export default function AdminLoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#2b2118] px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -right-36 size-[32rem] rounded-full bg-[#d0122d]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-[#c89f69]/15 blur-3xl"
      />

      <section className="relative w-full max-w-md rounded-3xl border border-white/10 bg-[#fffaf3] p-7 shadow-2xl shadow-black/30 sm:p-10">
        <Link
          href="/"
          className="mb-9 inline-flex rounded-xl bg-white px-4 py-3 ring-1 ring-[#2b2118]/10"
          aria-label="Go to Prokrate home"
        >
          <Image
            src="/images/pitcorp-header-logo.png"
            alt="Prokrate International Trading Corporation"
            width={3508}
            height={1374}
            priority
            className="h-12 w-auto"
          />
        </Link>

        <p className="text-xs font-semibold tracking-[0.2em] text-[#9b1020] uppercase">
          Administration
        </p>
        <h1 className="mt-2 font-serif text-3xl text-[#2b2118]">Welcome back</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          Sign in to manage your Prokrate storefront and content.
        </p>

        <div className="mt-7">
          <Suspense
            fallback={
              <div className="h-48 animate-pulse rounded-xl bg-[#f1e8dc]" />
            }
          >
            <AdminLoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
