"use client";

import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] p-6 text-stone-900 font-sans">
        <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-stone-900">Something went wrong</h1>
          <p className="mt-2 text-sm text-stone-600">
            {error?.message || "An unexpected error occurred while loading this page."}
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => reset()}
              className="rounded-xl bg-[#BD2031] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#a01824] transition"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="rounded-xl border border-stone-200 bg-stone-50 px-5 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition"
            >
              Return Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
