"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  ShoppingBag,
} from "lucide-react";

import StorefrontHeader from "@/components/storefront-header";
import StorefrontFooter from "@/components/storefront-footer";
import { supabase } from "@/lib/supabase/client";
import { clearCart, readSavedCart } from "@/lib/cart";
import { saveDevTestOrder } from "@/lib/dev-test-orders";
import type { CartItem } from "@/types/cart";
import { resolveCustomizationAssetUrl } from "@/lib/3d/storage-assets";

type OrderResult = {
  orderId?: string;
  orderNumber: string;
  totalAmount: number;
  message: string;
};

const initialForm = {
  customerName: "",
  email: "",
  phone: "",
  address1: "",
  address2: "",
  city: "",
  state: "",
  postalCode: "",
  notes: "",
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-3 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-100";

function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function generateCryptoUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // Version 4
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variant 10xx
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function CheckoutPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [copiedOrderNumber, setCopiedOrderNumber] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<OrderResult | null>(null);
  const [form, setForm] = useState(initialForm);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<
    Array<{
      id: string;
      label: string;
      recipient_name: string;
      phone: string;
      address_line_1: string;
      address_line_2: string | null;
      city: string;
      state: string;
      postal_code: string;
      is_default: boolean;
    }>
  >([]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  // Stable client idempotency token to prevent double submissions
  const idempotencyKeyRef = useRef<string>("");

  useEffect(() => {
    idempotencyKeyRef.current = generateCryptoUUID();

    try {
      const savedItems = readSavedCart();
      setItems(savedItems);
    } catch {
      setError("We could not read your saved cart. Please return to your cart.");
    } finally {
      setLoading(false);
    }

    // Auto-fill logged-in customer identity if session exists
    try {
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user) {
          setIsAuthenticated(true);
          const fullName =
            (user.user_metadata?.full_name as string) ||
            (user.user_metadata?.name as string) ||
            "";

          setForm((prev) => ({
            ...prev,
            email: prev.email || user.email || "",
            customerName: prev.customerName || fullName,
          }));

          supabase
            .from("addresses")
            .select(
              "id, label, recipient_name, phone, address_line_1, address_line_2, city, state, postal_code, is_default",
            )
            .eq("user_id", user.id)
            .order("is_default", { ascending: false })
            .then(({ data: addrRows }) => {
              if (addrRows && addrRows.length > 0) {
                setSavedAddresses(addrRows);
              }
            });
        }
      });
    } catch (err) {
      console.warn("Auth prefetch skipped in checkout:", err);
    }
  }, []);

  const estimatedSubtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + Number(item.unitPrice || 0) * item.quantity,
        0,
      ),
    [items],
  );

  const finalPayable = Math.max(
    0,
    estimatedSubtotal - (appliedCoupon?.discountAmount ?? 0),
  );

  async function handleApplyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError("Please enter a coupon code.");
      return;
    }
    setCouponError(null);
    setCouponLoading(true);
    try {
      const res = await fetch("/api/checkout/validate-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          couponCode: code,
          phone: form.phone,
          subtotal: estimatedSubtotal,
          productIds: items.map((i) => i.productId),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponError(data.error || "Invalid coupon code.");
        return;
      }
      setAppliedCoupon({
        code: data.code,
        discountAmount: Number(data.discountAmount ?? 0),
      });
    } catch {
      setCouponError("Could not validate coupon. Please try again.");
    } finally {
      setCouponLoading(false);
    }
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError(null);
  }

  async function launchRazorpayCheckout(orderId: string, orderNumber: string) {
    const rzpRes = await fetch("/api/payments/razorpay/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    });
    const rzpData = await rzpRes.json();
    if (!rzpRes.ok || !rzpData.razorpayOrderId || !rzpData.keyId) {
      setError(rzpData.error || "Could not initialize Razorpay payment.");
      return;
    }

    if (typeof window !== "undefined" && !(window as unknown as { Razorpay?: unknown }).Razorpay) {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Failed to load Razorpay Checkout."));
        document.body.appendChild(script);
      });
    }

    const RazorpayCtor = (window as unknown as {
      Razorpay: new (opts: Record<string, unknown>) => { open: () => void };
    }).Razorpay;

    const rzp = new RazorpayCtor({
      key: rzpData.keyId,
      amount: rzpData.amountPaise,
      currency: rzpData.currency || "INR",
      name: "CALVIN Aatamaker",
      description: `Order ${orderNumber}`,
      order_id: rzpData.razorpayOrderId,
      prefill: {
        name: form.customerName,
        email: form.email,
        contact: form.phone,
      },
      handler: async (resp: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        const verifyRes = await fetch("/api/payments/razorpay/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId, ...resp }),
        });
        const verifyData = await verifyRes.json();
        if (!verifyRes.ok || !verifyData.verified) {
          setError(verifyData.error || "Payment verification failed.");
          return;
        }
        setOrder({
          orderId,
          orderNumber,
          totalAmount: rzpData.amountPaise / 100,
          message: "Payment verified and order confirmed.",
        });
        clearCart();
        idempotencyKeyRef.current = generateCryptoUUID();
      },
      modal: {
        ondismiss: () => {
          setError("Payment was cancelled. You can retry payment safely.");
        },
      },
    });
    rzp.open();
  }

  async function submitCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (items.length === 0) {
      setError("Your cart is empty. Add an Aatamaker before checkout.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          couponCode: appliedCoupon?.code || undefined,
          idempotencyKey: idempotencyKeyRef.current,
          items: items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId ?? null,
            quantity: item.quantity,
            customisationDetails: item.customisationDetails ?? null,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Could not create the order. Please try again.");
        return;
      }

      if (process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === "true") {
        await launchRazorpayCheckout(data.orderId, data.orderNumber);
        return;
      }

      setOrder({
        orderId: data.orderId,
        orderNumber: data.orderNumber,
        totalAmount: data.totalAmount,
        message: data.message,
      });

      // Clear cart and rotate idempotency key immediately upon successful placement
      clearCart();
      idempotencyKeyRef.current = generateCryptoUUID();
    } catch {
      setError(
        "Could not connect to the checkout server. Please check your network and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTestOrder() {
    if (process.env.NODE_ENV === "production") return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout/test-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ totalAmount: finalPayable }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create test order.");
        return;
      }

      saveDevTestOrder({
        id: data.orderId,
        order_number: data.orderNumber,
        customer_name: form.customerName.trim() || "Local Test Customer",
        email: form.email.trim() || "test@local.dev",
        phone: form.phone.trim() || "9999999999",
        city: form.city.trim() || "Rajkot",
        state: form.state.trim() || "Gujarat",
        total_amount: data.totalAmount,
        currency: "INR",
        order_status: "pending",
        payment_status: "unpaid",
        payment_provider: "dev_test_skipped",
        created_at: new Date().toISOString(),
        isTestOrder: true,
        order_items: items.map((item, idx) => ({
          id: `${data.orderId}-item-${idx + 1}`,
          product_id: item.productId,
          variant_id: item.variantId ?? null,
          product_name: item.name,
          sku: item.sku ?? null,
          variant_name: item.variantName ?? null,
          unit_price: item.unitPrice,
          quantity: item.quantity,
          line_total: item.unitPrice * item.quantity,
          customisation_details: item.customisationDetails ?? null,
        })),
      });

      setOrder({
        orderId: data.orderId,
        orderNumber: data.orderNumber,
        totalAmount: data.totalAmount,
        message: data.message,
      });
    } catch {
      setError("Failed to place local test order.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#faf8f4] text-stone-900">
        <StorefrontHeader />
        <div className="flex min-h-[50vh] items-center justify-center gap-3 text-stone-500">
          <LoaderCircle size={22} className="animate-spin" />
          Preparing checkout…
        </div>
        <StorefrontFooter />
      </main>
    );
  }

  // 1. Order Confirmation Screen
  if (order) {
    const isTestOrder = order.orderNumber.startsWith("TEST-LOCAL-");
    return (
      <main className="min-h-screen bg-stone-50 text-stone-900">
        <StorefrontHeader />

        <div className="mx-auto flex min-h-[65vh] max-w-4xl items-center justify-center px-4 sm:px-6 py-10 sm:py-14">
          <section className="w-full max-w-xl rounded-2xl border border-stone-200 bg-white p-6 sm:p-9 shadow-xs">
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-[#C82026]">
                <CheckCircle2 size={28} />
              </div>

              <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.2em] text-[#C82026]">
                CALVIN AATAMAKER
              </p>

              <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
                Order Confirmed
              </h1>

              <p className="mt-1.5 text-sm text-stone-600">
                Thank you for your order!
              </p>
            </div>

            {isTestOrder && (
              <div className="mt-6 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-left">
                <p className="text-xs font-bold text-stone-900">
                  TEST ORDER — Payment Skipped
                </p>
                <p className="mt-0.5 text-xs text-stone-600 leading-relaxed">
                  This is a local development test order. No production database record, inventory change, or payment was created.
                </p>
              </div>
            )}

            <div className="mt-6 rounded-xl border border-stone-200 bg-white divide-y divide-stone-100">
              <div className="flex items-center justify-between gap-4 px-4 py-3.5 text-sm">
                <span className="text-stone-500">Order Number</span>
                <div className="flex items-center gap-2">
                  <strong className="font-mono text-stone-900">{order.orderNumber}</strong>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(order.orderNumber);
                      setCopiedOrderNumber(true);
                      setTimeout(() => setCopiedOrderNumber(false), 2000);
                    }}
                    className="rounded-md border border-stone-200 px-2 py-0.5 text-[11px] font-semibold text-stone-700 hover:border-[#C82026] hover:text-[#C82026] transition-colors"
                  >
                    {copiedOrderNumber ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 px-4 py-3.5 text-sm">
                <span className="text-stone-500">Order Total</span>
                <strong className="font-mono text-base font-bold text-stone-900">
                  {formatINR(order.totalAmount)}
                </strong>
              </div>

              <div className="flex items-center justify-between gap-4 px-4 py-3.5 text-sm">
                <span className="text-stone-500">Payment Status</span>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 border border-amber-200">
                  Payment Pending (Development)
                </span>
              </div>
            </div>

            {!isTestOrder && order.message && (
              <p className="mt-4 text-center text-xs leading-5 text-stone-500">
                {order.message}
              </p>
            )}

            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/products"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#C82026] px-6 py-3 text-sm font-semibold text-white hover:bg-[#A61A20] transition-colors"
              >
                <span>Continue Shopping</span>
                <ArrowRight size={16} />
              </Link>

              {isAuthenticated && !isTestOrder && order.orderId && (
                <Link
                  href={`/account/orders/${order.orderId}`}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
                >
                  View Order Details
                </Link>
              )}
            </div>
          </section>
        </div>

        <StorefrontFooter />
      </main>
    );
  }

  // 2. Empty Cart Screen
  if (items.length === 0) {
    return (
      <main className="min-h-screen bg-[#faf8f4] text-stone-900">
        <StorefrontHeader />

        <div className="mx-auto flex min-h-[45vh] max-w-7xl items-center justify-center px-5 py-12">
          <section className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-700">
              <ShoppingBag size={26} />
            </div>

            <h1 className="mt-5 text-2xl font-bold">Your cart is empty</h1>

            <p className="mt-3 text-sm leading-6 text-stone-500">
              Please add an Aatamaker before starting checkout.
            </p>

            <Link
              href="/products"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-700 px-5 py-3 font-semibold text-white hover:bg-red-800"
            >
              Browse machines
              <ArrowRight size={16} />
            </Link>

            <Link
              href="/cart"
              className="mt-4 block text-sm font-semibold text-stone-500 hover:text-red-700"
            >
              Return to cart
            </Link>
          </section>
        </div>

        <StorefrontFooter />
      </main>
    );
  }

  // 3. Checkout Form & Order Summary
  return (
    <main className="min-h-screen bg-[#faf8f4] text-stone-900">
      <StorefrontHeader />

      <div className="mx-auto max-w-7xl px-5 py-8 sm:py-10">
        <Link
          href="/cart"
          className="inline-flex items-center gap-2 text-sm font-semibold text-stone-500 hover:text-red-700"
        >
          <ArrowLeft size={16} />
          Back to cart
        </Link>

        <div className="mt-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-700">
            Order placement
          </p>

          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Checkout</h1>

          <p className="mt-2 text-sm text-stone-500">
            Enter your delivery information to place your order with CALVIN AATAMAKER.
          </p>

          {/* 3-Step Checkout Progress Indicator */}
          <div className="mt-5 flex flex-wrap items-center gap-2 sm:gap-3 rounded-xl border border-[#EEEEEE] bg-[#FFF8F7] px-4 py-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-[#C82026]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#C82026] text-[11px] font-bold text-white">1</span>
              <span>Delivery Details</span>
            </span>
            <span className="text-[#737373]" aria-hidden="true">→</span>
            <span className="inline-flex items-center gap-1.5 text-[#252525]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#C82026] text-[11px] font-bold text-[#C82026]">2</span>
              <span>Order Review</span>
            </span>
            <span className="text-[#737373]" aria-hidden="true">→</span>
            <span className="inline-flex items-center gap-1.5 text-[#737373]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-stone-300 text-[11px] font-bold text-[#737373]">3</span>
              <span>Payment (Unavailable in Dev)</span>
            </span>
          </div>
        </div>

        <div className="mt-8 grid items-start gap-7 lg:grid-cols-[1fr_380px]">
          <form onSubmit={submitCheckout} className="space-y-6">
            <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Contact information</h2>
                {isAuthenticated && (
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    Signed In
                  </span>
                )}
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium sm:col-span-2">
                  Full name *
                  <input
                    required
                    maxLength={100}
                    autoComplete="name"
                    placeholder="Enter recipient full name"
                    className={inputClass}
                    value={form.customerName}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        customerName: event.target.value,
                      })
                    }
                  />
                </label>

                <label className="block text-sm font-medium">
                  Email address *
                  <input
                    required
                    type="email"
                    maxLength={254}
                    autoComplete="email"
                    placeholder="name@example.com"
                    className={inputClass}
                    value={form.email}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        email: event.target.value,
                      })
                    }
                  />
                </label>

                <label className="block text-sm font-medium">
                  Mobile number *
                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    pattern="[6-9][0-9]{9}"
                    maxLength={10}
                    autoComplete="tel-national"
                    placeholder="10-digit mobile (e.g. 9876543210)"
                    className={inputClass}
                    value={form.phone}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        phone: event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 10),
                      })
                    }
                  />
                </label>
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
              <h2 className="text-lg font-bold">Delivery address</h2>
              {savedAddresses.length > 0 && (
                <div className="mb-3">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                    Use Saved Address
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const chosen = savedAddresses.find(
                        (a) => a.id === e.target.value,
                      );
                      if (!chosen) return;
                      setForm((prev) => ({
                        ...prev,
                        customerName: chosen.recipient_name || prev.customerName,
                        phone: chosen.phone || prev.phone,
                        address1: chosen.address_line_1,
                        address2: chosen.address_line_2 || "",
                        city: chosen.city,
                        state: chosen.state,
                        postalCode: chosen.postal_code,
                      }));
                    }}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900"
                  >
                    <option value="">Select a saved address...</option>
                    {savedAddresses.map((addr) => (
                      <option key={addr.id} value={addr.id}>
                        {addr.label} — {addr.recipient_name}, {addr.city} ({addr.postal_code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium sm:col-span-2">
                  Address line 1 *
                  <input
                    required
                    maxLength={200}
                    autoComplete="address-line1"
                    placeholder="Flat / house number, building, street"
                    className={inputClass}
                    value={form.address1}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        address1: event.target.value,
                      })
                    }
                  />
                </label>

                <label className="block text-sm font-medium sm:col-span-2">
                  Address line 2 (optional)
                  <input
                    maxLength={200}
                    autoComplete="address-line2"
                    placeholder="Landmark, colony, or area"
                    className={inputClass}
                    value={form.address2}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        address2: event.target.value,
                      })
                    }
                  />
                </label>

                <label className="block text-sm font-medium">
                  City *
                  <input
                    required
                    maxLength={100}
                    autoComplete="address-level2"
                    placeholder="City"
                    className={inputClass}
                    value={form.city}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        city: event.target.value,
                      })
                    }
                  />
                </label>

                <label className="block text-sm font-medium">
                  State / Territory *
                  <input
                    required
                    maxLength={100}
                    autoComplete="address-level1"
                    placeholder="State (e.g. Gujarat, Maharashtra)"
                    className={inputClass}
                    value={form.state}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        state: event.target.value,
                      })
                    }
                  />
                </label>

                <label className="block text-sm font-medium">
                  PIN code *
                  <input
                    required
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    autoComplete="postal-code"
                    placeholder="6-digit PIN"
                    className={inputClass}
                    value={form.postalCode}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        postalCode: event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 6),
                      })
                    }
                  />
                </label>

                <label className="block text-sm font-medium">
                  Country
                  <input
                    disabled
                    value="India"
                    className={`${inputClass} bg-stone-50 text-stone-500`}
                  />
                </label>

                <label className="block text-sm font-medium sm:col-span-2">
                  Delivery instructions / notes (optional)
                  <textarea
                    rows={3}
                    maxLength={500}
                    placeholder="Any specific delivery instructions"
                    className={inputClass}
                    value={form.notes}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        notes: event.target.value,
                      })
                    }
                  />
                </label>
              </div>
            </section>

            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              <AlertCircle size={20} className="mt-0.5 shrink-0" />

              <p>
                {process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === "true" ? (
                  <>
                    <strong>Secure checkout:</strong> Your order will be processed with online payment verification.
                  </>
                ) : (
                  <>
                    <strong>Online checkout &amp; payment not yet available:</strong> Payment gateway integration is currently paused. You can continue browsing products and using the Personalisation Studio, but order submission is temporarily disabled.
                  </>
                )}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || process.env.NEXT_PUBLIC_PAYMENTS_ENABLED !== "true"}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-5 py-4 text-sm font-bold text-white hover:bg-red-800 transition disabled:cursor-not-allowed disabled:bg-stone-400"
            >
              {submitting ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <ShieldCheck size={18} />
              )}

              {process.env.NEXT_PUBLIC_PAYMENTS_ENABLED !== "true"
                ? "Online Checkout Temporarily Unavailable"
                : submitting
                ? "Confirming order…"
                : "Place Order"}
            </button>
          </form>

          {/* Right Summary Sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-6">
            <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
              <h2 className="text-lg font-bold">Order summary</h2>

              <div className="mt-4 divide-y divide-stone-100">
                {items.map((item) => {
                  const rawPreview =
                    item.customPreviewUrl ||
                    (item.customisationDetails?._preview_storage_path as string | undefined) ||
                    (item.customisationDetails?._preview_image as string | undefined);
                  const previewImage = rawPreview ? resolveCustomizationAssetUrl(rawPreview) : null;
                  const isDemo = item.customizationMode === "demonstration" || item.customisationDetails?._mode === "demonstration";
                  const summaryText = typeof item.customisationDetails?._customization_summary === "string"
                    ? item.customisationDetails._customization_summary
                    : null;
                  const nonSystemEntries = item.customisationDetails
                    ? Object.entries(item.customisationDetails).filter(([k, v]) => !k.startsWith("_") && v !== null && v !== "" && v !== undefined)
                    : [];

                  return (
                    <div
                      key={item.id}
                      className="flex items-start gap-3 py-3 text-sm"
                    >
                      {previewImage ? (
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-stone-100 border border-amber-300">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={previewImage}
                            alt={`${item.name} custom artwork`}
                            className="h-full w-full object-contain p-0.5"
                          />
                        </div>
                      ) : item.image ? (
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-stone-100 border border-stone-200">
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            className="object-contain p-1"
                          />
                        </div>
                      ) : null}

                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-stone-900 truncate">{item.name}</p>

                        {item.variantName && (
                          <p className="text-xs text-stone-500">
                            Option: {item.variantName}
                          </p>
                        )}

                        {item.customisationDetails &&
                          Object.keys(item.customisationDetails).length > 0 && (
                            <div className="mt-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                                  <Sparkles size={10} className="text-amber-600" />
                                  3D Personalized
                                </span>
                                {isDemo && (
                                  <span className="rounded bg-amber-100 px-1 py-0.2 text-[9px] font-medium text-amber-900 border border-amber-300/60">
                                    Demo Prototype
                                  </span>
                                )}
                              </div>
                              {summaryText && (
                                <p className="text-[11px] text-stone-700 italic leading-tight">
                                  {summaryText}
                                </p>
                              )}
                              {nonSystemEntries.length > 0 && (
                                <p className="text-[11px] text-stone-500 truncate">
                                  {nonSystemEntries
                                    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`)
                                    .join(" · ")}
                                </p>
                              )}
                            </div>
                          )}

                        <p className="mt-1 text-xs text-stone-500">
                          Qty: {item.quantity} × {formatINR(Number(item.unitPrice))}
                        </p>
                      </div>

                      <span className="shrink-0 font-bold text-stone-900">
                        {formatINR(Number(item.unitPrice) * item.quantity)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 border-t border-stone-200 pt-4 space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Promo / Welcome Coupon
                </label>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                    <span>
                      Applied: <strong className="font-mono">{appliedCoupon.code}</strong> (-{formatINR(appliedCoupon.discountAmount)})
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="font-semibold text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="CALVIN-XXXX-XXXX"
                      className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-mono uppercase text-stone-900"
                    />
                    <button
                      type="button"
                      disabled={couponLoading}
                      onClick={handleApplyCoupon}
                      className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
                    >
                      {couponLoading ? "Checking..." : "Apply"}
                    </button>
                  </div>
                )}
                {couponError && (
                  <p className="text-xs text-red-700">{couponError}</p>
                )}
              </div>

              <div className="mt-3 space-y-2 border-t border-stone-200 pt-4 text-sm">
                <div className="flex justify-between gap-4 text-stone-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-stone-900">
                    {formatINR(estimatedSubtotal)}
                  </span>
                </div>

                {appliedCoupon && (
                  <div className="flex justify-between gap-4 text-emerald-700">
                    <span>Coupon ({appliedCoupon.code})</span>
                    <span className="font-semibold">
                      -{formatINR(appliedCoupon.discountAmount)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between gap-4 text-stone-600">
                  <span>Delivery</span>
                  <span className="font-semibold text-emerald-700">FREE</span>
                </div>

                <div className="flex justify-between gap-4 border-t border-stone-200 pt-3 text-base">
                  <span className="font-bold text-stone-900">Total</span>
                  <strong className="font-bold text-[#C82026]">
                    {formatINR(finalPayable)}
                  </strong>
                </div>
              </div>

              {process.env.NODE_ENV !== "production" && (
                <button
                  type="button"
                  disabled={submitting || items.length === 0}
                  onClick={handleTestOrder}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-stone-400 bg-stone-50 px-4 py-2.5 text-xs font-semibold text-stone-800 hover:border-[#C82026] hover:text-[#C82026] disabled:opacity-50 transition-colors"
                >
                  Place Test Order (Payment Skipped)
                </button>
              )}

              <p className="mt-4 text-xs leading-5 text-stone-500">
                Authoritative prices and inventory are cryptographically verified by the server during order creation.
              </p>
            </section>
          </aside>
        </div>
      </div>

      <StorefrontFooter />
    </main>
  );
}
