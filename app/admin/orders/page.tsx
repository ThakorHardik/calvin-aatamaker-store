"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Eye,
  LoaderCircle,
  Package,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { isDevelopmentTestOrder } from "@/lib/orders/test-order";
import {
  CANONICAL_ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  getOrderType,
  normalizeOrderStatus,
  type CanonicalOrderStatus,
} from "@/lib/orders/lifecycle";
import { AdminHeader } from "@/components/admin/admin-header";
import { readDevTestOrders } from "@/lib/dev-test-orders";

type OrderLine = {
  id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  sku: string | null;
  variant_name: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  customisation_details: Record<string, unknown> | null;
};

type Order = {
  id: string;
  order_number: string;
  customer_id: string | null;
  customer_name: string;
  email: string;
  phone: string;
  shipping_address_line1: string;
  shipping_address_line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  subtotal: number;
  shipping_amount: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  currency: string;
  order_status: string;
  payment_status: string;
  payment_provider: string | null;
  payment_reference: string | null;
  customer_notes: string | null;
  created_at: string;
  updated_at: string;
  is_test_order?: boolean | null;
  order_items: OrderLine[];
};

function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function paymentStatusStyle(status: string) {
  switch ((status || "").toLowerCase()) {
    case "paid":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "failed":
      return "bg-red-50 text-red-700 border-red-200";
    case "refunded":
      return "bg-stone-100 text-stone-700 border-stone-200";
    default:
      return "bg-amber-50 text-amber-800 border-amber-200";
  }
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);
  const [dateRange, setDateRange] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "customized" | "standard" | "mixed">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | CanonicalOrderStatus>("all");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const headers: HeadersInit = {};
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        status: statusFilter,
        paymentStatus: paymentFilter,
        dateRange,
        sort: sortBy,
      });
      if (search.trim()) {
        params.set("search", search.trim());
      }

      const res = await fetch(`/api/admin/orders?${params.toString()}`, {
        headers,
        cache: "no-store",
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "Failed to load orders.");
      }

      const dbOrders = Array.isArray(json.orders) ? json.orders : [];
      const devOrders =
        process.env.NODE_ENV !== "production"
          ? readDevTestOrders().filter((o) => {
              if (statusFilter !== "all" && o.order_status !== statusFilter) return false;
              if (paymentFilter !== "all" && o.payment_status !== paymentFilter) return false;
              if (search.trim()) {
                const q = search.trim().toLowerCase();
                const hay = `${o.order_number} ${o.customer_name} ${o.email} ${o.phone}`.toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            })
          : [];

      const merged = page === 1 ? [...(devOrders as unknown as Order[]), ...dbOrders] : dbOrders;
      setOrders(merged);
      setTotalCount(
        (typeof json.totalCount === "number" ? json.totalCount : dbOrders.length) +
          devOrders.length
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, statusFilter, paymentFilter, dateRange, sortBy]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const summary = useMemo(() => {
    let customized = 0;
    let standard = 0;
    let pendingOrConfirmed = 0;
    let inProduction = 0;
    let readyForDispatch = 0;
    let dispatched = 0;
    let delivered = 0;
    let cancelled = 0;

    for (const o of orders) {
      const t = getOrderType(o.order_items);
      if (t === "customized" || t === "mixed") customized++;
      else standard++;

      const st = normalizeOrderStatus(o.order_status);
      if (st === "order_placed" || st === "confirmed") pendingOrConfirmed++;
      else if (st === "artwork_review" || st === "in_production") inProduction++;
      else if (st === "ready_for_dispatch") readyForDispatch++;
      else if (st === "dispatched") dispatched++;
      else if (st === "delivered") delivered++;
      else if (st === "cancelled") cancelled++;
    }

    return {
      total: orders.length,
      customized,
      standard,
      pendingOrConfirmed,
      inProduction,
      readyForDispatch,
      dispatched,
      delivered,
      cancelled,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const orderType = getOrderType(o.order_items);
      if (typeFilter !== "all" && orderType !== typeFilter) return false;

      const normStatus = normalizeOrderStatus(o.order_status);
      if (statusFilter !== "all" && normStatus !== statusFilter) return false;

      if (
        paymentFilter !== "all" &&
        (o.payment_status || "pending").toLowerCase() !== paymentFilter
      ) {
        return false;
      }

      if (fromDate) {
        const orderDay = o.created_at.slice(0, 10);
        if (orderDay < fromDate) return false;
      }
      if (toDate) {
        const orderDay = o.created_at.slice(0, 10);
        if (orderDay > toDate) return false;
      }

      if (q) {
        const matchesOrder =
          o.order_number.toLowerCase().includes(q) ||
          o.customer_name.toLowerCase().includes(q) ||
          o.email.toLowerCase().includes(q) ||
          o.phone.toLowerCase().includes(q) ||
          (o.order_items || []).some((item) =>
            item.product_name.toLowerCase().includes(q)
          );
        if (!matchesOrder) return false;
      }

      return true;
    });
  }, [orders, search, typeFilter, statusFilter, paymentFilter, fromDate, toDate]);

  return (
    <main className="flex-1 p-5 sm:p-7 lg:p-10 max-w-[1440px] mx-auto w-full">
      <AdminHeader
        title="Orders Management"
        subtitle="Track customized and standard orders, inspect production artwork, and manage fulfillment."
        breadcrumbs={[{ label: "Sales" }, { label: "Orders" }]}
        actions={
          <button
            type="button"
            onClick={() => void loadOrders()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-2xs hover:bg-stone-50 transition"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        }
      />

      {error && (
        <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => {
            setTypeFilter("all");
            setStatusFilter("all");
          }}
          className="rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs hover:border-stone-300 transition"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            All Orders
          </p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{summary.total}</p>
        </button>

        <button
          type="button"
          onClick={() => setTypeFilter("customized")}
          className="rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs hover:border-[#bf1e2e]/40 transition"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#bf1e2e]">
            Customized
          </p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{summary.customized}</p>
        </button>

        <button
          type="button"
          onClick={() => setTypeFilter("standard")}
          className="rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs hover:border-stone-300 transition"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
            Standard
          </p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{summary.standard}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("in_production")}
          className="rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs hover:border-indigo-300 transition"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
            In Production
          </p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{summary.inProduction}</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("dispatched")}
          className="rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs hover:border-cyan-300 transition"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-700">
            Dispatched / Delivered
          </p>
          <p className="mt-1 text-2xl font-bold text-stone-900">
            {summary.dispatched + summary.delivered}
          </p>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="mb-5 grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative min-w-0 sm:col-span-2 lg:col-span-4">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, email, phone, product..."
            className="w-full min-w-0 rounded-xl border border-stone-200 bg-stone-50 pl-9 pr-8 py-2 text-sm text-stone-900 outline-none focus:border-[#bf1e2e] focus:bg-white transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <select
          value={typeFilter}
          onChange={(e) =>
            setTypeFilter(e.target.value as "all" | "customized" | "standard" | "mixed")
          }
          className="min-w-0 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 outline-none focus:border-[#bf1e2e] lg:col-span-2"
        >
          <option value="all">All Order Types</option>
          <option value="customized">Customized Only</option>
          <option value="standard">Standard Only</option>
          <option value="mixed">Mixed Orders</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | CanonicalOrderStatus)
          }
          className="min-w-0 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 outline-none focus:border-[#bf1e2e] lg:col-span-2"
        >
          <option value="all">All Statuses</option>
          {CANONICAL_ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_LABELS[st]}
            </option>
          ))}
        </select>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="min-w-0 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 outline-none focus:border-[#bf1e2e] lg:col-span-2"
        >
          <option value="all">All Payments</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>

        <div className="grid grid-cols-1 gap-2 sm:col-span-2 sm:grid-cols-2 lg:col-span-12">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
            className="min-w-0 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs text-stone-700 outline-none focus:border-[#bf1e2e]"
            title="From date"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To date"
            className="min-w-0 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs text-stone-700 outline-none focus:border-[#bf1e2e]"
            title="To date"
          />
        </div>
      </div>

      {/* Orders List */}
      <div className="rounded-2xl border border-stone-200 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-stone-500">
            <LoaderCircle size={16} className="animate-spin" />
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <Package size={32} className="mx-auto text-stone-300 mb-3" />
            <p className="text-sm font-semibold text-stone-700">
              No matching orders found.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {filteredOrders.map((order) => {
              const orderType = getOrderType(order.order_items);
              const normStatus = normalizeOrderStatus(order.order_status);
              const isTest = isDevelopmentTestOrder(order);

              return (
                <div
                  key={order.id}
                  className="flex flex-col gap-4 p-4 sm:p-5 hover:bg-stone-50/60 transition lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-stone-900">
                        {order.order_number}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          orderType === "customized"
                            ? "bg-[#bf1e2e]/10 text-[#bf1e2e]"
                            : orderType === "mixed"
                              ? "bg-purple-50 text-purple-700"
                              : "bg-stone-100 text-stone-600"
                        }`}
                      >
                        {orderType !== "standard" && <Sparkles size={11} />}
                        {orderType === "customized"
                          ? "Customized"
                          : orderType === "mixed"
                            ? "Mixed"
                            : "Standard"}
                      </span>
                      {isTest && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          TEST ORDER
                        </span>
                      )}
                      <span className="text-xs text-stone-400">
                        {formatDate(order.created_at)}
                      </span>
                    </div>

                    <div className="text-xs text-stone-600">
                      <span className="font-semibold text-stone-800">
                        {order.customer_name}
                      </span>{" "}
                      · {order.email} · {order.phone}
                    </div>

                    <div className="text-xs text-stone-500 truncate">
                      {(order.order_items || [])
                        .map((i) => `${i.product_name} × ${i.quantity}`)
                        .join(", ")}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <span
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                        ORDER_STATUS_STYLES[normStatus]
                      }`}
                    >
                      {ORDER_STATUS_LABELS[normStatus]}
                    </span>

                    <span
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold capitalize ${paymentStatusStyle(
                        order.payment_status
                      )}`}
                    >
                      Pay: {order.payment_status || "pending"}
                    </span>

                    <span className="min-w-[90px] text-right font-mono text-sm font-bold text-stone-900">
                      {formatINR(order.total_amount)}
                    </span>

                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-900 shadow-2xs hover:border-[#bf1e2e] hover:bg-[#bf1e2e] hover:text-white focus:outline-none focus:ring-2 focus:ring-[#bf1e2e]/20 transition"
                    >
                      <Eye size={13} />
                      Open Details
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!loading && totalCount > 0 && (
          <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-xs text-stone-600">
            <div>
              Showing{" "}
              <strong className="text-stone-900">
                {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalCount)}
              </strong>{" "}
              of <strong className="text-stone-900">{totalCount}</strong> orders
            </div>

            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                aria-label="Sort orders"
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-800 outline-none focus:border-[#C82026]"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="highest">Highest value</option>
                <option value="lowest">Lowest value</option>
              </select>

              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Orders per page"
                className="rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs font-medium text-stone-800 outline-none focus:border-[#C82026]"
              >
                <option value={20}>20 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
              </select>

              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-2 font-mono text-stone-800">
                {page} / {Math.max(1, Math.ceil(totalCount / pageSize))}
              </span>
              <button
                type="button"
                disabled={page >= Math.ceil(totalCount / pageSize)}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
