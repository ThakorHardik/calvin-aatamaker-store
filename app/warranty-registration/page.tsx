"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ArrowRight,
  ChevronDown,
  PackageCheck,
} from "lucide-react";
import StorefrontHeader from "@/components/storefront-header";
import StorefrontFooter from "@/components/storefront-footer";
import { createClient } from "@/lib/supabase/client";

type RegistrationResult = {
  registration_number: string;
  product_name: string;
  order_number: string;
  created_at?: string;
};

export default function WarrantyRegistrationPage() {
  const [customerName, setCustomerName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [productName, setProductName] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [products, setProducts] = useState<Array<{ id: string; name: string }>>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registration, setRegistration] = useState<RegistrationResult | null>(null);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from("products")
          .select("id, name")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true });
        if (active && Array.isArray(data)) {
          setProducts(data);
        }
      } catch {
        // Keep empty list on fetch failure
      } finally {
        if (active) setLoadingProducts(false);
      }
    }
    loadProducts();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const contact = mobile.trim() || email.trim();
    if (!customerName.trim() || !orderNumber.trim() || !contact || !productName.trim()) {
      setError(
        "Please enter your full name, a registered mobile number or email address, your order number, and product name."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/warranty-registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          orderNumber: orderNumber.trim(),
          contact,
          productName: productName.trim(),
          purchaseDate: purchaseDate.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "Unable to register warranty.");
      }
      setRegistration(json.registration);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to register warranty.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#242424]">
      <StorefrontHeader />

      <main className="flex-1 bg-[#FAF7F2]">
        {/* Content */}
        <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
          {registration ? (
            <div className="border border-[#414D43]/25 bg-white p-7 sm:p-10 shadow-xs">
              <div className="mx-auto max-w-lg text-center">
                <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#414D43]/10 text-[#414D43]">
                  <CheckCircle2 size={30} />
                </div>
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B18D60]">
                  Confirmation
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold text-[#242424]">
                  Warranty Registration Successful
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#5C5852]">
                  Your product registration has been recorded in our system. Keep your reference
                  number below for future support.
                </p>

                <div className="mt-6 border border-[#E8E0D4] bg-[#FAF7F2] px-5 py-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A746C]">
                    Registration Reference
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold tracking-wider text-[#242424]">
                    {registration.registration_number}
                  </p>
                </div>

                <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-[#E8E0D4] pt-6 text-left text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#7A746C]">
                      Product
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#242424]">
                      {registration.product_name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#7A746C]">
                      Order Number
                    </dt>
                    <dd className="mt-0.5 font-mono font-medium text-[#242424]">
                      {registration.order_number}
                    </dd>
                  </div>
                  {purchaseDate && (
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#7A746C]">
                        Purchase Date
                      </dt>
                      <dd className="mt-0.5 font-medium text-[#242424]">{purchaseDate}</dd>
                    </div>
                  )}
                </dl>

                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Link
                    href="/products"
                    className="inline-flex w-full items-center justify-center gap-2 bg-[#414D43] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#333D35] sm:w-auto"
                  >
                    <span>Explore Storefront</span>
                    <ArrowRight size={14} />
                  </Link>
                  <Link
                    href="/track-order"
                    className="inline-flex w-full items-center justify-center border border-[#D8CFC2] bg-white px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#242424] transition-colors hover:border-[#242424] sm:w-auto"
                  >
                    Track an Order
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="border border-[#E8E0D4] bg-white p-6 sm:p-10 shadow-xs space-y-8"
            >
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 border border-[#C82026]/30 bg-[#FFF5F5] px-4 py-3 text-xs font-medium text-[#A6191E]"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Section 01 */}
              <div className="space-y-5">
                <div className="border-b border-[#E8E0D4] pb-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B18D60]">
                    01 — Your Details
                  </p>
                  <p className="mt-1 text-xs text-[#6B655E]">
                    Enter the name and contact details used when placing your order.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="wr-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#4A4640]"
                  >
                    Full Name <span className="text-[#C82026]">*</span>
                  </label>
                  <input
                    id="wr-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Rajesh Patel"
                    className="mt-2 h-11 w-full border border-[#D8CFC2] bg-white px-3.5 text-sm text-[#242424] placeholder:text-[#9A938A] focus:border-[#414D43] focus:outline-none"
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="wr-mobile"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#4A4640]"
                    >
                      Mobile Number <span className="text-[#C82026]">*</span>
                    </label>
                    <input
                      id="wr-mobile"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="mt-2 h-11 w-full border border-[#D8CFC2] bg-white px-3.5 text-sm text-[#242424] placeholder:text-[#9A938A] focus:border-[#414D43] focus:outline-none"
                    />
                    <p className="mt-1.5 text-[11px] text-[#7A746C]">
                      Registered mobile number (or enter email below).
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="wr-email"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#4A4640]"
                    >
                      Email Address
                    </label>
                    <input
                      id="wr-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-2 h-11 w-full border border-[#D8CFC2] bg-white px-3.5 text-sm text-[#242424] placeholder:text-[#9A938A] focus:border-[#414D43] focus:outline-none"
                    />
                    <p className="mt-1.5 text-[11px] text-[#7A746C]">
                      Used if you prefer email verification.
                    </p>
                  </div>
                </div>
              </div>

              {/* Section 02 */}
              <div className="space-y-5">
                <div className="border-b border-[#E8E0D4] pb-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B18D60]">
                    02 — Purchase Details
                  </p>
                  <p className="mt-1 text-xs text-[#6B655E]">
                    Match the order number and product name from your CALVIN order confirmation.
                  </p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="wr-order"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#4A4640]"
                    >
                      Order Number / Invoice Number <span className="text-[#C82026]">*</span>
                    </label>
                    <input
                      id="wr-order"
                      type="text"
                      required
                      value={orderNumber}
                      onChange={(e) => setOrderNumber(e.target.value)}
                      placeholder="e.g. CA-10294"
                      className="mt-2 h-11 w-full border border-[#D8CFC2] bg-white px-3.5 font-mono text-sm text-[#242424] placeholder:font-sans placeholder:text-[#9A938A] focus:border-[#414D43] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="wr-date"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#4A4640]"
                    >
                      Purchase Date
                    </label>
                    <div className="relative mt-2">
                      <input
                        id="wr-date"
                        type="date"
                        max={new Date().toISOString().slice(0, 10)}
                        value={purchaseDate}
                        onChange={(e) => setPurchaseDate(e.target.value)}
                        className="h-11 w-full border border-[#D8CFC2] bg-white px-3.5 text-sm text-[#242424] focus:border-[#414D43] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="wr-product"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#4A4640]"
                  >
                    Product <span className="text-[#C82026]">*</span>
                  </label>
                  <div className="relative mt-2">
                    <PackageCheck
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A938A]"
                    />
                    <select
                      id="wr-product"
                      required
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      disabled={loadingProducts}
                      className="h-11 w-full appearance-none border border-[#D8CFC2] bg-white pl-10 pr-10 text-sm text-[#242424] focus:border-[#414D43] focus:outline-none disabled:cursor-wait disabled:opacity-70"
                    >
                      <option value="">
                        {loadingProducts ? "Loading products..." : "Select your product"}
                      </option>
                      {products.map((product) => (
                        <option key={product.id} value={product.name}>
                          {product.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7A746C]"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#7A746C]">
                    Select the product from your CALVIN order.
                  </p>
                </div>
              </div>

              <div className="border-t border-[#E8E0D4] pt-6">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 border border-[#B18D60]/40 bg-[#242424] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#3A3A3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B18D60] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle size={16} className="animate-spin" />
                      <span>Registering Warranty...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} />
                      <span>Register My Warranty</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </section>
      </main>

      <StorefrontFooter />
    </div>
  );
}
