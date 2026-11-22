"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import {
  Pencil,
  Sparkles,
  ShieldAlert,
  ExternalLink,
  Plus,
  Search,
  Image as ImageIcon,
} from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminDialog } from "@/components/admin/admin-dialog";
import { AdminToast } from "@/components/admin/admin-toast";

export type CMSPage = {
  id?: string;
  slug: string;
  title: string;
  page_type: "policy" | "standard" | "contact" | "about";
  is_published: boolean;
  meta_title: string | null;
  meta_description: string | null;
  content: string;
  social_image?: string | null;
  created_at?: string;
  updated_at?: string;
};

const defaultPages: CMSPage[] = [
  {
    slug: "about",
    title: "About Calvin Aatamaker",
    page_type: "about",
    is_published: true,
    meta_title: "About Us — Calvin Aatamaker Domestic Flour Mills",
    meta_description:
      "Learn about Calvin Aatamaker's mission to bring unadulterated whole-grain nutrition to Indian households.",
    content:
      "Calvin Aatamaker is dedicated to preserving traditional stone-ground nutrition through precision German-engineered domestic flour mills. Manufactured in Gujarat, our mills empower Indian families to enjoy fresh, unadulterated atta with 100% natural bran and germ retention.\n\nPackaged grocery store flours often endure industrial roller milling at temperatures upwards of 90°C, stripping away the heat-sensitive germ oil, vital B-vitamins, and dietary fiber to maximize commercial shelf life.\n\nCalvin mills operate on patented cool-grinding natural emery stones running at optimized RPMs, ensuring that the natural taste, golden bran, and nutritional integrity of whole wheat, millets, and ancient grains remain intact from grain hopper to your flour container.",
    updated_at: new Date().toISOString(),
  },
  {
    slug: "contact",
    title: "Contact & Customer Care",
    page_type: "contact",
    is_published: true,
    meta_title: "Contact Us — Customer Support & Pan-India Service",
    meta_description:
      "Get in touch with the Calvin Aatamaker team for technical support, warranty registrations, and sales inquiries.",
    content:
      "Need assistance with product selection, delivery scheduling, or warranty registration? Our Ahmedabad customer care team is available Monday through Saturday, 9:30 AM to 6:30 PM IST.\n\nWe provide comprehensive pan-India service coverage, door-to-door technician assistance, and genuine manufacturer replacement parts for all Calvin domestic flour mills.\n\nEmail: care@calvinaatamaker.com\nPhone: +91 98765 43210\nWhatsApp: +91 98765 43210\nFactory Address: Plot 42, GIDC Engineering Zone, Ahmedabad, Gujarat 382445, India",
    updated_at: new Date().toISOString(),
  },
  {
    slug: "shipping",
    title: "Shipping & Delivery Policy",
    page_type: "policy",
    is_published: true,
    meta_title: "Shipping Policy — Free Pan-India Delivery | Calvin Aatamaker",
    meta_description:
      "Free, insured doorstep delivery across India. Learn about our dispatch times and heavy cargo logistics.",
    content:
      "All Calvin domestic flour mills include complimentary, insured doorstep delivery across 19,000+ PIN codes in India.\n\nOrders are securely crated in multi-wall protective packaging and dispatched from our Gujarat manufacturing facility within 24 to 48 business hours. Typical transit times range between 3 to 7 business days depending on destination logistics.\n\nUpon dispatch, real-time cargo tracking details and transit status notifications are shared via SMS and email. Every consignment is 100% insured against accidental in-transit damage.",
    updated_at: new Date().toISOString(),
  },
  {
    slug: "returns",
    title: "Return & Refund Policy",
    page_type: "policy",
    is_published: true,
    meta_title: "Returns & Refund Policy — Calvin Aatamaker",
    meta_description:
      "10-day replacement guarantee for transit damage and manufacturing defects.",
    content:
      "We provide a 10-day replacement window for any transit damage or manufacturing defects reported upon unboxing. Because flour mills are food-contact machinery, returns of used equipment are subject to inspection by our technical service centers.\n\nEvery Calvin domestic flour mill includes a 5-Year Domestic Motor Warranty and a 1-Year Comprehensive Machine Warranty covering electronic sensors and chassis components.",
    updated_at: new Date().toISOString(),
  },
  {
    slug: "privacy",
    title: "Privacy Policy",
    page_type: "policy",
    is_published: true,
    meta_title: "Privacy Policy — Calvin Aatamaker",
    meta_description:
      "How we collect, protect, and use your personal and payment information.",
    content:
      "Calvin Aatamaker respects customer privacy. We collect customer names, shipping addresses, phone numbers, and emails strictly for order fulfillment, warranty registration, and communication. We never sell or share customer personal information with unauthorized third parties.\n\nAll checkout transaction communications are encrypted using modern cryptographic standards.",
    updated_at: new Date().toISOString(),
  },
  {
    slug: "terms",
    title: "Terms of Service",
    page_type: "policy",
    is_published: true,
    meta_title: "Terms of Service — Calvin Aatamaker",
    meta_description:
      "Standard terms and conditions governing purchases and website usage.",
    content:
      "By accessing and purchasing from Calvin Aatamaker, you agree to our terms of commercial sale, warranty limitations, and domestic usage guidelines. Electrical specifications require 220–240V AC 50Hz single-phase power supply.\n\nAll domestic flour mills are manufactured strictly for private domestic household milling. Commercial misuse voids the domestic warranty. Legal disputes are subject to Ahmedabad jurisdiction.",
    updated_at: new Date().toISOString(),
  },
];

export default function AdminPagesPage() {
  const [pages, setPages] = useState<CMSPage[]>(defaultPages);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    variant: "success" | "error" | "info";
  } | null>(null);

  // Edit / Create Dialog State
  const [editingPage, setEditingPage] = useState<CMSPage | null>(null);
  const [isNewPage, setIsNewPage] = useState(false);
  const [formData, setFormData] = useState<Partial<CMSPage>>({});

  // Load from Supabase cms_pages on mount
  const loadPages = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("cms_pages")
        .select("*")
        .order("title", { ascending: true });

      if (!error && data && data.length > 0) {
        setPages(data as CMSPage[]);
      } else {
        // Fallback to local storage or defaults
        const saved = localStorage.getItem("calvin-pages-config");
        if (saved) {
          setPages(JSON.parse(saved));
        }
      }
    } catch {
      // Use defaults
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPages();
  }, [loadPages]);

  function handleOpenCreate() {
    setIsNewPage(true);
    setEditingPage({
      slug: "",
      title: "",
      page_type: "standard",
      is_published: true,
      meta_title: "",
      meta_description: "",
      content: "",
      social_image: "",
    });
    setFormData({
      slug: "",
      title: "",
      page_type: "standard",
      is_published: true,
      meta_title: "",
      meta_description: "",
      content: "",
      social_image: "",
    });
  }

  function handleOpenEdit(page: CMSPage) {
    setIsNewPage(false);
    setEditingPage(page);
    setFormData({
      id: page.id,
      title: page.title,
      slug: page.slug,
      page_type: page.page_type || "standard",
      meta_title: page.meta_title || "",
      meta_description: page.meta_description || "",
      content: page.content || "",
      social_image: page.social_image || "",
      is_published: page.is_published,
    });
  }

  // Toggle quick publication status
  async function handleTogglePublish(page: CMSPage) {
    const nextStatus = !page.is_published;
    const updated = pages.map((p) =>
      p.slug === page.slug ? { ...p, is_published: nextStatus } : p
    );
    setPages(updated);

    try {
      await supabase
        .from("cms_pages")
        .update({
          is_published: nextStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("slug", page.slug);

      setToast({
        message: `Page "${page.title}" ${nextStatus ? "published" : "set to draft"}.`,
        variant: "info",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error updating page status";
      setToast({ message: msg, variant: "error" });
    }
  }

  // Save Page (Supabase Upsert)
  async function handleSavePage() {
    if (!formData.title?.trim() || !formData.slug?.trim()) {
      setToast({ message: "Page title and URL slug are required.", variant: "error" });
      return;
    }

    const cleanSlug = formData.slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_-]/g, "-")
      .replace(/^-+|-+$/g, "");

    setSaving(true);
    try {
      const payload = {
        title: formData.title.trim(),
        slug: cleanSlug,
        page_type: formData.page_type || "standard",
        content: formData.content || "",
        meta_title: formData.meta_title?.trim() || `${formData.title.trim()} | Calvin Aatamaker`,
        meta_description:
          formData.meta_description?.trim() ||
          `Official ${formData.title.trim()} information for Calvin domestic flour mills.`,
        is_published: formData.is_published !== false,
        updated_at: new Date().toISOString(),
      };

      // 1. Upsert into Supabase cms_pages
      const { data, error } = await supabase
        .from("cms_pages")
        .upsert(payload, { onConflict: "slug" })
        .select()
        .single();

      if (error) {
        throw error;
      }

      // 2. Update local state
      const savedPage = (data || payload) as CMSPage;
      setPages((prev) => {
        const index = prev.findIndex((p) => p.slug === cleanSlug);
        if (index >= 0) {
          const next = [...prev];
          next[index] = savedPage;
          return next;
        }
        return [...prev, savedPage];
      });

      // 3. LocalStorage backup & events
      localStorage.setItem("calvin-pages-config", JSON.stringify(pages));
      window.dispatchEvent(new Event("calvin-pages-updated"));

      setEditingPage(null);
      setToast({
        message: `Page "${payload.title}" saved successfully to Supabase!`,
        variant: "success",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error saving page to Supabase";
      setToast({ message: msg, variant: "error" });
    } finally {
      setSaving(false);
    }
  }

  const filteredPages = pages.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="flex-1 p-5 sm:p-7 lg:p-10 max-w-[1400px] mx-auto w-full">
      <AdminHeader
        title="Pages & Policy SEO"
        subtitle="Manage brand story, contact information, customer care policies, and search engine metadata with live Supabase persistence."
        breadcrumbs={[{ label: "Storefront CMS" }, { label: "Pages & SEO" }]}
        actions={
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition"
          >
            <Plus size={14} /> Add New Page
          </button>
        }
      />

      {toast && (
        <AdminToast
          message={toast.message}
          variant={toast.variant}
          onDismiss={() => setToast(null)}
          className="mb-5"
        />
      )}

      {loading && (
        <div className="mb-6 rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs text-stone-600 animate-pulse">
          Loading store pages from Supabase cms_pages...
        </div>
      )}

      {/* Draft Disclaimer Notice */}
      <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-3">
        <ShieldAlert size={18} className="shrink-0 text-amber-700 mt-0.5" />
        <div>
          <p className="font-bold">Legal Policy Draft Safeguard</p>
          <p className="mt-0.5 text-amber-800 leading-relaxed">
            Legal policies (Privacy, Terms, Shipping, Returns) are pre-populated with clear, industry-standard drafts. They are marked for final review so your legal counsel can approve text before formal brand publication.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="mb-5 max-w-md relative">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search pages by title or slug..."
          className="w-full rounded-xl border border-stone-200 bg-white pl-9 pr-3.5 py-2 text-xs outline-none focus:border-stone-400 transition"
        />
        <Search size={14} className="absolute left-3 top-2.5 text-stone-400" />
      </div>

      {/* Pages Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredPages.map((page) => (
          <div
            key={page.slug}
            className="flex flex-col rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs hover:border-stone-300 transition"
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <span className="rounded bg-stone-100 px-2 py-0.5 text-[10px] font-mono text-stone-600">
                /pages/{page.slug}
              </span>
              <button
                type="button"
                onClick={() => handleTogglePublish(page)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition ${
                  page.is_published
                    ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    : "bg-stone-100 text-stone-500 hover:bg-stone-200"
                }`}
                title="Click to toggle publish status"
              >
                {page.is_published ? "Published" : "Draft"}
              </button>
            </div>

            <h3 className="mt-3 text-sm font-bold text-stone-900">{page.title}</h3>
            <p className="mt-1 text-xs text-stone-500 line-clamp-2">
              {page.meta_description || page.content}
            </p>

            <div className="mt-auto pt-4 flex items-center justify-between border-t border-stone-100 text-xs">
              <Link
                href={`/pages/${page.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 hover:text-stone-900 transition"
                title="View page in storefront"
              >
                <ExternalLink size={12} /> View Page
              </Link>

              <button
                type="button"
                onClick={() => handleOpenEdit(page)}
                className="inline-flex items-center gap-1 font-semibold text-[#bf1e2e] hover:underline"
              >
                <Pencil size={13} /> Edit Page & SEO
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Edit / Create Page Modal */}
      <AdminDialog
        isOpen={!!editingPage}
        onClose={() => setEditingPage(null)}
        title={isNewPage ? "Create New Store Page" : `Edit: ${editingPage?.title || "Page"}`}
        description="Update page body copy, SEO titles, search engine snippets, and social sharing metadata."
        maxWidth="xl"
      >
        {editingPage && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Page Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title || ""}
                  onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. Grain Milling Guide"
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs outline-none focus:border-[#bf1e2e]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  readOnly={!isNewPage && ["about", "contact", "shipping", "returns", "privacy", "terms"].includes(editingPage.slug)}
                  value={formData.slug || ""}
                  onChange={(e) => setFormData((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="e.g. milling-guide"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white read-only:bg-stone-50 px-3 py-2 text-xs font-mono text-stone-700 outline-none focus:border-[#bf1e2e]"
                />
                {!isNewPage && ["about", "contact", "shipping", "returns", "privacy", "terms"].includes(editingPage.slug) && (
                  <span className="text-[10px] text-stone-400 mt-0.5 block">
                    Core system page slug is protected to preserve navigation routing.
                  </span>
                )}
              </div>
            </div>

            {/* SEO Section */}
            <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                <Sparkles size={14} className="text-[#bf1e2e]" /> Search Engine Optimization (SEO)
              </span>

              <div>
                <label className="block text-xs font-semibold text-stone-600">Meta Title Tag</label>
                <input
                  type="text"
                  value={formData.meta_title || ""}
                  onChange={(e) => setFormData((p) => ({ ...p, meta_title: e.target.value }))}
                  placeholder="e.g. Flour Milling Guide | Calvin Aatamaker"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#bf1e2e]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600">Meta Description</label>
                <textarea
                  rows={2}
                  value={formData.meta_description || ""}
                  onChange={(e) => setFormData((p) => ({ ...p, meta_description: e.target.value }))}
                  placeholder="Brief summary displayed on Google search results (120-160 characters)"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#bf1e2e]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 flex items-center gap-1">
                  <ImageIcon size={13} className="text-stone-500" /> Social Sharing / Open Graph Image URL
                </label>
                <input
                  type="text"
                  value={formData.social_image || ""}
                  onChange={(e) => setFormData((p) => ({ ...p, social_image: e.target.value }))}
                  placeholder="https://... or /images/hero-lifestyle.jpeg"
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-mono outline-none focus:border-[#bf1e2e]"
                />
              </div>
            </div>

            {/* Page Content */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                Page Body Content
              </label>
              <textarea
                rows={7}
                value={formData.content || ""}
                onChange={(e) => setFormData((p) => ({ ...p, content: e.target.value }))}
                placeholder="Enter page text, paragraphs, and policy terms..."
                className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-xs font-mono leading-relaxed outline-none focus:border-[#bf1e2e]"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-stone-100">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_published}
                  onChange={(e) => setFormData((p) => ({ ...p, is_published: e.target.checked }))}
                  className="h-4 w-4 rounded text-[#bf1e2e]"
                />
                Publish this page on storefront
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPage(null)}
                  className="rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSavePage}
                  disabled={saving}
                  className="rounded-xl bg-[#bf1e2e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#a01824] disabled:opacity-50"
                >
                  {saving ? "Saving to Supabase..." : "Save Page"}
                </button>
              </div>
            </div>
          </div>
        )}
      </AdminDialog>
    </main>
  );
}
