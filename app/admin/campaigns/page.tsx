"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Gift,
  LoaderCircle,
  Search,
} from "lucide-react";

type CampaignSettings = {
  campaign_name?: string;
  coupon_code?: string | null;
  popup_heading?: string;
  popup_description?: string;
  is_enabled: boolean;
  popup_delay_seconds: number;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  minimum_order_amount: number;
  maximum_discount: number | null;
  coupon_expiry_days: number;
  first_order_only: boolean;
  usage_limit: number;
  starts_at: string | null;
  ends_at: string | null;
};

type IssuedCouponRow = {
  id: string;
  code: string;
  discount_type: string;
  discount_value: number;
  minimum_order_amount: number;
  max_redemptions: number | null;
  redemption_count: number;
  expires_at: string | null;
  is_active: boolean;
  masked_phone: string;
  created_at: string;
};

export default function AdminCampaignsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishedSuccess, setPublishedSuccess] = useState(false);
  const [settings, setSettings] = useState<CampaignSettings>({
    campaign_name: "Welcome Gift",
    coupon_code: "",
    popup_heading: "Your First Order Deserves a Little Something Extra.",
    popup_description:
      "Sign in with your name and mobile number to unlock your exclusive welcome discount.",
    is_enabled: false,
    popup_delay_seconds: 5,
    discount_type: "percentage",
    discount_value: 10,
    minimum_order_amount: 0,
    maximum_discount: null,
    coupon_expiry_days: 7,
    first_order_only: true,
    usage_limit: 1,
    starts_at: null,
    ends_at: null,
  });
  const [coupons, setCoupons] = useState<IssuedCouponRow[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async (q = "") => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/welcome-campaign${q ? `?q=${encodeURIComponent(q)}` : ""}`,
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load campaign settings.");
        return;
      }
      if (data.settings) setSettings(data.settings);
      setCoupons(data.coupons || []);
    } catch {
      setError("Network error loading campaign data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function saveWithStatus(nextEnabled: boolean) {
    setError(null);
    setSuccess(null);
    setPublishedSuccess(false);

    const trimmedCode = (settings.coupon_code ?? "").trim().toUpperCase();
    if (nextEnabled) {
      if (!trimmedCode || trimmedCode.length < 3) {
        setError("Please enter a valid Coupon Code (at least 3 characters) before publishing.");
        return;
      }
      if (!settings.discount_value || settings.discount_value <= 0) {
        setError("Discount value must be greater than 0 before publishing.");
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        ...settings,
        coupon_code: trimmedCode || null,
        is_enabled: nextEnabled,
      };
      const res = await fetch("/api/admin/welcome-campaign", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_settings", settings: payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save settings.");
        return;
      }
      setSettings(data.settings || payload);
      if (nextEnabled) {
        if (data.settings?.is_enabled !== true) {
          setError("Campaign was saved, but database did not confirm is_enabled = true.");
          return;
        }
        const pubRes = await fetch("/api/welcome-campaign", { cache: "no-store" });
        const pubData = await pubRes.json().catch(() => ({}));
        if (!pubRes.ok || pubData?.isEnabled !== true) {
          setError("Campaign saved, but public API did not confirm isEnabled = true.");
          return;
        }
        setPublishedSuccess(true);
        setSuccess("Welcome Gift Published Successfully! Your campaign is now live.");
      } else {
        setSuccess(
          settings.is_enabled
            ? "Welcome Gift campaign paused. It is no longer visible on the storefront."
            : "Welcome Gift saved as draft.",
        );
      }
    } catch {
      setError("Network error saving settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    await saveWithStatus(true);
  }

  async function handleDeactivate(couponId: string) {
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/admin/welcome-campaign", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "deactivate_coupon", couponId }),
    });
    if (res.ok) {
      setSuccess("Coupon deactivated.");
      loadData(search);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-stone-900">
          Welcome Gift & Coupon Campaign
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Configure the delayed welcome popup, coupon rules, and view issued rewards.
        </p>
      </div>

      {success && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
          {publishedSuccess && (
            <a
              href="https://www.calvinhome.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <span>View Live Store</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="font-display text-lg font-bold text-stone-900">
              Campaign Rules
            </h2>
          </div>
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
              settings.is_enabled
                ? "bg-emerald-100 text-emerald-800"
                : "bg-stone-100 text-stone-700"
            }`}
          >
            {settings.is_enabled ? "Published (Live)" : "Draft (Paused)"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600">
              Campaign Name
            </label>
            <input
              type="text"
              value={settings.campaign_name ?? "Welcome Gift"}
              onChange={(e) =>
                setSettings({ ...settings, campaign_name: e.target.value })
              }
              placeholder="Welcome Gift"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600">
              Coupon Code (Mandatory)
            </label>
            <input
              type="text"
              value={settings.coupon_code ?? ""}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  coupon_code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
                })
              }
              placeholder="WELCOME10"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-mono uppercase"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600">
              Popup Delay (5–10s)
            </label>
            <input
              type="number"
              min={5}
              max={10}
              value={settings.popup_delay_seconds}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  popup_delay_seconds: Number(e.target.value),
                })
              }
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600">
              Discount Type
            </label>
            <select
              value={settings.discount_type}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  discount_type: e.target.value as "percentage" | "fixed",
                })
              }
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed (₹)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600">
              Discount Value
            </label>
            <input
              type="number"
              min={1}
              value={settings.discount_value}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  discount_value: Number(e.target.value),
                })
              }
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600">
              Min Order Amount (₹)
            </label>
            <input
              type="number"
              min={0}
              value={settings.minimum_order_amount}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  minimum_order_amount: Number(e.target.value),
                })
              }
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600">
              Max Discount (₹, optional)
            </label>
            <input
              type="number"
              min={0}
              value={settings.maximum_discount ?? ""}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  maximum_discount: e.target.value ? Number(e.target.value) : null,
                })
              }
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600">
              Coupon Expiry (Days)
            </label>
            <input
              type="number"
              min={1}
              value={settings.coupon_expiry_days}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  coupon_expiry_days: Number(e.target.value),
                })
              }
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input
            type="checkbox"
            checked={settings.first_order_only}
            onChange={(e) =>
              setSettings({ ...settings, first_order_only: e.target.checked })
            }
            className="h-4 w-4 rounded border-stone-300"
          />
          <span>First-order customers only</span>
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={saving || loading}
            onClick={() => saveWithStatus(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
          >
            {saving && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
            <span>{saving ? "Publishing..." : "Save & Publish"}</span>
          </button>

          <button
            type="button"
            disabled={saving || loading}
            onClick={() => saveWithStatus(false)}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-60"
          >
            <span>{settings.is_enabled ? "Pause Campaign" : "Save as Draft"}</span>
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-lg font-bold text-stone-900">
            Issued Welcome Coupons ({coupons.length})
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                loadData(e.target.value);
              }}
              placeholder="Search coupon code..."
              className="w-full rounded-xl border border-stone-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>
        </div>

        {coupons.length === 0 ? (
          <p className="text-sm text-stone-500">No welcome coupons issued yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 text-xs uppercase text-stone-500">
                <tr>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Phone</th>
                  <th className="py-2 pr-4">Discount</th>
                  <th className="py-2 pr-4">Redemptions</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {coupons.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 pr-4 font-mono font-semibold">{c.code}</td>
                    <td className="py-2.5 pr-4 text-stone-600">{c.masked_phone}</td>
                    <td className="py-2.5 pr-4">
                      {c.discount_type === "fixed"
                        ? `₹${c.discount_value}`
                        : `${c.discount_value}%`}
                    </td>
                    <td className="py-2.5 pr-4">
                      {c.redemption_count} / {c.max_redemptions ?? "∞"}
                    </td>
                    <td className="py-2.5 pr-4">
                      {c.is_active ? "Active" : "Inactive"}
                    </td>
                    <td className="py-2.5 text-right">
                      {c.is_active && c.redemption_count === 0 && (
                        <button
                          type="button"
                          onClick={() => handleDeactivate(c.id)}
                          className="text-xs font-semibold text-red-700 hover:underline"
                        >
                          Deactivate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
