"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  MapPin,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type AddressRecord = {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  address_line_1: string;
  address_line_2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
};

type AddressFormState = {
  label: string;
  recipient_name: string;
  phone: string;
  address_line_1: string;
  address_line_2: string;
  landmark: string;
  city: string;
  state: string;
  postal_code: string;
  is_default: boolean;
};

const EMPTY_FORM: AddressFormState = {
  label: "Home",
  recipient_name: "",
  phone: "",
  address_line_1: "",
  address_line_2: "",
  landmark: "",
  city: "",
  state: "",
  postal_code: "",
  is_default: false,
};

export default function AddressBookClient({
  userId,
  initialAddresses,
}: {
  userId: string;
  initialAddresses: AddressRecord[];
}) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [addresses, setAddresses] = useState<AddressRecord[]>(initialAddresses);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AddressFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function openNewForm() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, is_default: addresses.length === 0 });
    setShowForm(true);
    setError(null);
    setSuccess(null);
  }

  function openEditForm(addr: AddressRecord) {
    setEditingId(addr.id);
    setForm({
      label: addr.label || "Home",
      recipient_name: addr.recipient_name,
      phone: addr.phone,
      address_line_1: addr.address_line_1,
      address_line_2: addr.address_line_2 ?? "",
      landmark: addr.landmark ?? "",
      city: addr.city,
      state: addr.state,
      postal_code: addr.postal_code,
      is_default: addr.is_default,
    });
    setShowForm(true);
    setError(null);
    setSuccess(null);
  }

  async function reloadAddresses() {
    const { data } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_id", userId)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });
    if (data) setAddresses(data as AddressRecord[]);
    router.refresh();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanPhone = form.phone.replace(/\D/g, "");
    const phone10 =
      cleanPhone.length === 12 && cleanPhone.startsWith("91")
        ? cleanPhone.slice(2)
        : cleanPhone;

    if (form.recipient_name.trim().length < 2) {
      setError("Recipient name must be at least 2 characters.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone10)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (form.address_line_1.trim().length < 5) {
      setError("Address Line 1 must be at least 5 characters.");
      return;
    }
    if (!/^\d{6}$/.test(form.postal_code.trim())) {
      setError("Please enter a valid 6-digit Indian PIN code.");
      return;
    }

    setSaving(true);
    try {
      if (form.is_default) {
        await supabase
          .from("addresses")
          .update({ is_default: false })
          .eq("user_id", userId);
      }

      const payload = {
        user_id: userId,
        label: form.label.trim() || "Home",
        recipient_name: form.recipient_name.trim(),
        phone: phone10,
        address_line_1: form.address_line_1.trim(),
        address_line_2: form.address_line_2.trim() || null,
        landmark: form.landmark.trim() || null,
        city: form.city.trim(),
        state: form.state.trim(),
        postal_code: form.postal_code.trim(),
        country: "India",
        is_default: form.is_default,
      };

      if (editingId) {
        const { error: updateErr } = await supabase
          .from("addresses")
          .update(payload)
          .eq("id", editingId)
          .eq("user_id", userId);
        if (updateErr) throw updateErr;
        setSuccess("Address updated.");
      } else {
        const { error: insertErr } = await supabase
          .from("addresses")
          .insert(payload);
        if (insertErr) throw insertErr;
        setSuccess("Address added.");
      }

      setShowForm(false);
      setEditingId(null);
      await reloadAddresses();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save address.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSetDefault(id: string) {
    setBusyId(id);
    setError(null);
    setSuccess(null);
    try {
      await supabase
        .from("addresses")
        .update({ is_default: false })
        .eq("user_id", userId);
      const { error: err } = await supabase
        .from("addresses")
        .update({ is_default: true })
        .eq("id", id)
        .eq("user_id", userId);
      if (err) throw err;
      setSuccess("Default delivery address updated.");
      await reloadAddresses();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to set default.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setError(null);
    setSuccess(null);
    try {
      const { error: err } = await supabase
        .from("addresses")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      if (err) throw err;
      setSuccess("Address removed.");
      await reloadAddresses();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete address.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-900 sm:text-3xl">
            Delivery Addresses
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Manage your saved Indian delivery addresses.
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Address</span>
          </button>
        )}
      </div>

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-stone-900">
            {editingId ? "Edit Address" : "Add Delivery Address"}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                Label (e.g. Home, Office)
              </label>
              <input
                type="text"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                Recipient Name *
              </label>
              <input
                type="text"
                required
                value={form.recipient_name}
                onChange={(e) =>
                  setForm({ ...form, recipient_name: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                Mobile Number (10 digits) *
              </label>
              <input
                type="tel"
                inputMode="numeric"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9876543210"
                className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                PIN Code (6 digits) *
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={form.postal_code}
                onChange={(e) =>
                  setForm({ ...form, postal_code: e.target.value.replace(/\D/g, "") })
                }
                placeholder="380001"
                className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
              Address Line 1 *
            </label>
            <input
              type="text"
              required
              value={form.address_line_1}
              onChange={(e) =>
                setForm({ ...form, address_line_1: e.target.value })
              }
              placeholder="House / Flat No., Building, Street"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                Address Line 2
              </label>
              <input
                type="text"
                value={form.address_line_2}
                onChange={(e) =>
                  setForm({ ...form, address_line_2: e.target.value })
                }
                placeholder="Area, Colony (optional)"
                className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                Landmark
              </label>
              <input
                type="text"
                value={form.landmark}
                onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                placeholder="Near... (optional)"
                className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                City *
              </label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                State *
              </label>
              <input
                type="text"
                required
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
              className="h-4 w-4 rounded border-stone-300 text-[var(--accent)]"
            />
            <span>Set as default delivery address</span>
          </label>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
            >
              {saving && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
              <span>{saving ? "Saving..." : "Save Address"}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="rounded-xl border border-stone-200 px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {addresses.length === 0 && !showForm ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
          <MapPin className="mx-auto h-8 w-8 text-stone-400" />
          <p className="mt-3 text-sm font-medium text-stone-900">
            No saved addresses yet
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Add a delivery address for faster checkout.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-700">
                    {addr.label}
                  </span>
                  {addr.is_default && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                      <Star className="h-3 w-3 fill-emerald-600" />
                      Default
                    </span>
                  )}
                </div>
                <p className="mt-3 font-semibold text-stone-900">
                  {addr.recipient_name}
                </p>
                <p className="mt-1 text-sm text-stone-600">
                  {addr.address_line_1}
                  {addr.address_line_2 ? `, ${addr.address_line_2}` : ""}
                  {addr.landmark ? ` (Near ${addr.landmark})` : ""}
                </p>
                <p className="text-sm text-stone-600">
                  {addr.city}, {addr.state} — {addr.postal_code}
                </p>
                <p className="mt-1 text-xs font-medium text-stone-500">
                  Mobile: +91 {addr.phone}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
                {!addr.is_default && (
                  <button
                    type="button"
                    disabled={busyId === addr.id}
                    onClick={() => handleSetDefault(addr.id)}
                    className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                  >
                    Set Default
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyId === addr.id}
                  onClick={() => openEditForm(addr)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                >
                  <Pencil className="h-3 w-3" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  disabled={busyId === addr.id}
                  onClick={() => handleDelete(addr.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
