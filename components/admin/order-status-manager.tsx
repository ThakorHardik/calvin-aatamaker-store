"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Send,
  Truck,
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  getAllowedNextStatuses,
  normalizeOrderStatus,
  type CanonicalOrderStatus,
} from "@/lib/orders/lifecycle";

export type OrderHistoryEntry = {
  id: string;
  order_id: string;
  previous_status: string | null;
  new_status: string;
  changed_by?: string | null;
  changed_by_email?: string | null;
  internal_note?: string | null;
  customer_message?: string | null;
  cancellation_reason?: string | null;
  created_at: string;
};

type Props = {
  orderId: string;
  currentStatus: string;
  hasCustomizedItems: boolean;
  courierName?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  history: OrderHistoryEntry[];
  onUpdated: () => Promise<void> | void;
};

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function OrderStatusManager({
  orderId,
  currentStatus,
  hasCustomizedItems,
  courierName: initialCourier,
  trackingNumber: initialTrackingNumber,
  trackingUrl: initialTrackingUrl,
  history,
  onUpdated,
}: Props) {
  const normCurrent = normalizeOrderStatus(currentStatus);
  const allowedNext = getAllowedNextStatuses(normCurrent, hasCustomizedItems);

  const [selectedStatus, setSelectedStatus] = useState<CanonicalOrderStatus | "">(
    allowedNext[0] || ""
  );
  const [internalNote, setInternalNote] = useState("");
  const [customerMessage, setCustomerMessage] = useState("");
  const [cancellationReason, setCancellationReason] = useState("");
  const [courierName, setCourierName] = useState(initialCourier || "");
  const [trackingNumber, setTrackingNumber] = useState(initialTrackingNumber || "");
  const [trackingUrl, setTrackingUrl] = useState(initialTrackingUrl || "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedStatus) return;

    if (selectedStatus === "cancelled" && !cancellationReason.trim()) {
      setFeedback({
        type: "error",
        text: "Please enter a cancellation reason before cancelling this order.",
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const idempotencyKey = `${orderId}:${selectedStatus}:${Date.now()}`;
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          orderId,
          orderStatus: selectedStatus,
          internalNote: internalNote.trim() || undefined,
          customerMessage: customerMessage.trim() || undefined,
          cancellationReason:
            selectedStatus === "cancelled" ? cancellationReason.trim() : undefined,
          courierName:
            selectedStatus === "dispatched" ? courierName.trim() : undefined,
          trackingNumber:
            selectedStatus === "dispatched" ? trackingNumber.trim() : undefined,
          trackingUrl:
            selectedStatus === "dispatched" ? trackingUrl.trim() : undefined,
          idempotencyKey,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "Failed to update order status.");
      }

      setInternalNote("");
      setCustomerMessage("");
      setCancellationReason("");
      setFeedback({
        type: "success",
        text: `Order status updated to ${ORDER_STATUS_LABELS[selectedStatus]}.`,
      });
      await onUpdated();
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update order status.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Status Update Form */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-stone-900">
              Fulfillment & Status Management
            </h3>
            <p className="text-xs text-stone-500">
              Update production or dispatch progress. Payment status is managed separately.
            </p>
          </div>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold ${
              ORDER_STATUS_STYLES[normCurrent]
            }`}
          >
            {ORDER_STATUS_LABELS[normCurrent]}
          </span>
        </div>

        {feedback && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 size={14} />
            ) : (
              <AlertTriangle size={14} />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {allowedNext.length === 0 ? (
          <p className="mt-4 text-xs text-stone-500">
            This order is in a terminal state ({ORDER_STATUS_LABELS[normCurrent]}). No further
            standard transitions are available.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Next Status
                </label>
                <select
                  value={selectedStatus}
                  onChange={(e) =>
                    setSelectedStatus(e.target.value as CanonicalOrderStatus)
                  }
                  className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-stone-800 outline-none focus:border-[#bf1e2e]"
                >
                  {allowedNext.map((st) => (
                    <option key={st} value={st}>
                      {ORDER_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Customer-Visible Message (Optional)
                </label>
                <input
                  type="text"
                  value={customerMessage}
                  onChange={(e) => setCustomerMessage(e.target.value)}
                  placeholder="e.g. Your artwork is approved and in production."
                  className="mt-1.5 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-[#bf1e2e]"
                />
              </div>
            </div>

            {selectedStatus === "dispatched" && (
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-cyan-200 bg-cyan-50/50 p-3.5 sm:grid-cols-3">
                <div>
                  <label className="flex items-center gap-1 text-xs font-semibold text-cyan-900">
                    <Truck size={12} /> Courier / Provider
                  </label>
                  <input
                    type="text"
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="e.g. BlueDart / Delhivery"
                    className="mt-1 w-full rounded-lg border border-cyan-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-cyan-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-cyan-900">
                    Tracking Number
                  </label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="AWB / Tracking ID"
                    className="mt-1 w-full rounded-lg border border-cyan-200 bg-white px-2.5 py-1.5 text-xs font-mono outline-none focus:border-cyan-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-cyan-900">
                    Tracking URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={trackingUrl}
                    onChange={(e) => setTrackingUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1 w-full rounded-lg border border-cyan-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-cyan-600"
                  />
                </div>
              </div>
            )}

            {selectedStatus === "cancelled" && (
              <div className="rounded-xl border border-red-200 bg-red-50/60 p-3.5">
                <label className="block text-xs font-semibold text-red-800">
                  Cancellation Reason (Required) *
                </label>
                <input
                  type="text"
                  required
                  value={cancellationReason}
                  onChange={(e) => setCancellationReason(e.target.value)}
                  placeholder="Explain why this order is being cancelled..."
                  className="mt-1.5 w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-xs outline-none focus:border-red-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                Internal Admin Note (Private)
              </label>
              <textarea
                rows={2}
                value={internalNote}
                onChange={(e) => setInternalNote(e.target.value)}
                placeholder="Internal production or support note (never shown to customer)..."
                className="mt-1.5 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs outline-none focus:border-[#bf1e2e]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving || !selectedStatus}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#bf1e2e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#a01824] disabled:opacity-50 transition"
              >
                <Send size={13} />
                {saving ? "Saving..." : "Save Status Update"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Activity Timeline */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
        <h3 className="text-sm font-bold text-stone-900 mb-3">
          Order Activity Timeline
        </h3>
        {history.length === 0 ? (
          <p className="text-xs text-stone-400">
            No status history events recorded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {history.map((entry) => {
              const newNorm = normalizeOrderStatus(entry.new_status);
              return (
                <div
                  key={entry.id}
                  className="flex gap-3 rounded-xl border border-stone-100 bg-stone-50/70 p-3 text-xs"
                >
                  <Clock size={14} className="mt-0.5 shrink-0 text-stone-400" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-stone-800">
                        {entry.previous_status
                          ? `${ORDER_STATUS_LABELS[normalizeOrderStatus(entry.previous_status)]} → `
                          : ""}
                        {ORDER_STATUS_LABELS[newNorm]}
                      </span>
                      <span className="text-[11px] text-stone-400">
                        {formatDateTime(entry.created_at)}
                      </span>
                    </div>
                    {entry.customer_message && (
                      <p className="text-stone-700">
                        <span className="font-semibold">Customer update:</span>{" "}
                        {entry.customer_message}
                      </p>
                    )}
                    {entry.internal_note && (
                      <p className="text-stone-500">
                        <span className="font-semibold">Internal note:</span>{" "}
                        {entry.internal_note}
                      </p>
                    )}
                    {entry.cancellation_reason && (
                      <p className="text-red-700">
                        <span className="font-semibold">Cancellation reason:</span>{" "}
                        {entry.cancellation_reason}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
