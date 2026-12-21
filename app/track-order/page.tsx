"use client";

import { useState, type FormEvent } from "react";
import {
  Truck,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ExternalLink,
  Package,
  MapPin,
  CreditCard,
  XCircle,
} from "lucide-react";
import StorefrontHeader from "@/components/storefront-header";
import StorefrontFooter from "@/components/storefront-footer";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  type CanonicalOrderStatus,
} from "@/lib/orders/lifecycle";

type TrackedOrder = {
  order_number: string;
  created_at: string;
  updated_at: string;
  order_status: CanonicalOrderStatus;
  payment_status: string;
  total_amount: number;
  currency: string;
  destination: string;
  courier_name?: string | null;
  tracking_number?: string | null;
  tracking_url?: string | null;
  cancellation_reason?: string | null;
  stages: CanonicalOrderStatus[];
  items: Array<{
    id: string;
    product_name: string;
    variant_name: string | null;
    quantity: number;
  }>;
  history: Array<{
    new_status: string;
    customer_message?: string | null;
    cancellation_reason?: string | null;
    created_at: string;
  }>;
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setOrder(null);

    if (!orderNumber.trim() || !contact.trim()) {
      setError("Please enter both your Order Number and registered mobile number or email.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/track-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: orderNumber.trim(),
          contact: contact.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "Unable to track this order.");
      }
      setOrder(json.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to track this order.");
    } finally {
      setLoading(false);
    }
  }

  const currentStageIndex = order ? order.stages.indexOf(order.order_status) : -1;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#242424]">
      <StorefrontHeader />

      <main className="flex-1 bg-[#FAF7F2]">
        {/* Lookup & Results */}
        <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 space-y-8">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="border border-[#E8E0D4] bg-white p-6 sm:p-8 shadow-xs space-y-5"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B18D60]">
                Order Lookup
              </p>
              <p className="mt-1 text-xs text-[#6B655E]">
                Enter your Order Number along with the mobile number or email address used at
                checkout.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 border border-[#C82026]/30 bg-[#FFF5F5] px-4 py-3 text-xs font-medium text-[#A6191E]"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="to-order"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#4A4640]"
                >
                  Order Number <span className="text-[#C82026]">*</span>
                </label>
                <input
                  id="to-order"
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
                  htmlFor="to-contact"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#4A4640]"
                >
                  Registered Mobile or Email <span className="text-[#C82026]">*</span>
                </label>
                <input
                  id="to-contact"
                  type="text"
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="+91 98765 43210 or you@example.com"
                  className="mt-2 h-11 w-full border border-[#D8CFC2] bg-white px-3.5 text-sm text-[#242424] placeholder:text-[#9A938A] focus:border-[#414D43] focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-12 w-full items-center justify-center gap-2 border border-[#B18D60]/40 bg-[#242424] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#3A3A3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B18D60] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer sm:w-auto sm:min-w-[220px]"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={16} className="animate-spin" />
                    <span>Checking Status...</span>
                  </>
                ) : (
                  <>
                    <Truck size={16} />
                    <span>Track My Order</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {order && (
            <div className="space-y-6">
              {/* Order Summary */}
              <div className="border border-[#E8E0D4] bg-white p-6 sm:p-8 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E8E0D4] pb-5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B18D60]">
                      Order Summary
                    </p>
                    <h2 className="mt-1 font-mono text-xl font-bold text-[#242424]">
                      {order.order_number}
                    </h2>
                    <p className="mt-1 text-xs text-[#6B655E]">
                      Placed on {formatDate(order.created_at)}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center px-3 py-1 text-xs font-semibold border rounded-full ${
                      ORDER_STATUS_STYLES[order.order_status] ||
                      "bg-stone-100 text-stone-700 border-stone-200"
                    }`}
                  >
                    {ORDER_STATUS_LABELS[order.order_status] || order.order_status}
                  </span>
                </div>

                <div className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
                  <div className="flex items-start gap-2.5">
                    <MapPin size={16} className="mt-0.5 shrink-0 text-[#B18D60]" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A746C]">
                        Destination
                      </p>
                      <p className="mt-0.5 font-medium text-[#242424]">{order.destination}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <CreditCard size={16} className="mt-0.5 shrink-0 text-[#B18D60]" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A746C]">
                        Payment Status
                      </p>
                      <p className="mt-0.5 font-medium capitalize text-[#242424]">
                        {order.payment_status}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Truck size={16} className="mt-0.5 shrink-0 text-[#B18D60]" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A746C]">
                        Shipment
                      </p>
                      {order.courier_name || order.tracking_number ? (
                        <div className="mt-0.5 space-y-0.5">
                          <p className="font-medium text-[#242424]">
                            {order.courier_name || "Courier Assigned"}
                          </p>
                          {order.tracking_number && (
                            <p className="font-mono text-xs text-[#5C5852]">
                              AWB: {order.tracking_number}
                            </p>
                          )}
                          {order.tracking_url && (
                            <a
                              href={order.tracking_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#414D43] underline underline-offset-2 hover:text-[#242424]"
                            >
                              <span>Track Shipment</span>
                              <ExternalLink size={11} />
                            </a>
                          )}
                        </div>
                      ) : (
                        <p className="mt-0.5 text-xs text-[#6B655E]">
                          Tracking details will appear once dispatched.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Progress Timeline */}
              <div className="border border-[#E8E0D4] bg-white p-6 sm:p-8 shadow-xs">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B18D60]">
                  Order Progress
                </p>

                {order.order_status === "cancelled" ? (
                  <div className="mt-4 flex items-start gap-3 border border-[#C82026]/25 bg-[#FFF5F5] p-4">
                    <XCircle size={20} className="mt-0.5 shrink-0 text-[#C82026]" />
                    <div>
                      <p className="text-sm font-semibold text-[#A6191E]">Order Cancelled</p>
                      {order.cancellation_reason && (
                        <p className="mt-1 text-xs text-[#6B655E]">
                          Reason: {order.cancellation_reason}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {order.stages.map((stage, idx) => {
                      const isDone = currentStageIndex >= idx;
                      const isCurrent = currentStageIndex === idx;
                      const matchedEvent = [...order.history]
                        .reverse()
                        .find((h) => h.new_status === stage);

                      return (
                        <li
                          key={stage}
                          className={`border p-4 transition-colors ${
                            isCurrent
                              ? "border-[#414D43] bg-[#FAF7F2]"
                              : isDone
                                ? "border-[#414D43]/30 bg-white"
                                : "border-[#E8E0D4] bg-white/60 opacity-70"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-semibold ${
                                isDone ? "text-[#242424]" : "text-[#7A746C]"
                              }`}
                            >
                              {ORDER_STATUS_LABELS[stage] || stage}
                            </span>
                            <CheckCircle2
                              size={16}
                              className={isDone ? "text-[#414D43]" : "text-[#D8CFC2]"}
                            />
                          </div>
                          <p className="mt-1.5 text-[11px] text-[#7A746C]">
                            {matchedEvent
                              ? formatDateTime(matchedEvent.created_at)
                              : isCurrent
                                ? "Current stage"
                                : isDone
                                  ? "Completed"
                                  : "Pending"}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                )}

                {order.history.length > 0 && (
                  <div className="mt-6 border-t border-[#E8E0D4] pt-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A746C]">
                      Confirmed Updates
                    </p>
                    <ul className="mt-3 space-y-2.5">
                      {order.history.map((event, idx) => (
                        <li
                          key={`${event.new_status}-${idx}`}
                          className="flex flex-wrap items-baseline justify-between gap-2 border-l-2 border-[#B18D60] pl-3 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-[#242424]">
                              {ORDER_STATUS_LABELS[
                                event.new_status as CanonicalOrderStatus
                              ] || event.new_status}
                            </span>
                            {event.customer_message && (
                              <span className="ml-2 text-[#5C5852]">
                                — {event.customer_message}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#7A746C]">
                            {formatDateTime(event.created_at)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Product Summary */}
              <div className="border border-[#E8E0D4] bg-white p-6 sm:p-8 shadow-xs">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B18D60]">
                  Items in This Order
                </p>
                <ul className="mt-4 divide-y divide-[#E8E0D4]">
                  {order.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-4 py-3 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#E8E0D4] bg-[#FAF7F2] text-[#414D43]">
                          <Package size={16} />
                        </div>
                        <div>
                          <p className="font-medium text-[#242424]">{item.product_name}</p>
                          {item.variant_name && (
                            <p className="text-xs text-[#6B655E]">{item.variant_name}</p>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#4A4640]">
                        Qty: {item.quantity}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      </main>

      <StorefrontFooter />
    </div>
  );
}
