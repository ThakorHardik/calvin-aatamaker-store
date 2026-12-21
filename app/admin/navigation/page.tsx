"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import {
  Plus,
  Trash2,
  Pencil,
  Save,
  ExternalLink,
  Link as LinkIcon,
  Share2,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  FolderTree,
  CornerDownRight,
} from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminDialog } from "@/components/admin/admin-dialog";
import { AdminToast } from "@/components/admin/admin-toast";

export type NavChild = {
  id: string;
  label: string;
  href: string;
  isExternal: boolean;
  isEnabled: boolean;
};

export type NavLink = {
  id: string;
  label: string;
  href: string;
  isExternal: boolean;
  isEnabled: boolean;
  children?: NavChild[];
};

export type FooterColumn = {
  title: string;
  links: NavLink[];
};

export type SocialLinks = {
  whatsapp: string;
  instagram: string;
  facebook: string;
  youtube: string;
};

const defaultHeaderLinks: NavLink[] = [
  { id: "h1", label: "Home", href: "/", isExternal: false, isEnabled: true },
  {
    id: "h2",
    label: "Shop",
    href: "/products",
    isExternal: false,
    isEnabled: true,
    children: [
      { id: "h2-1", label: "All Flour Mills", href: "/products", isExternal: false, isEnabled: true },
      { id: "h2-2", label: "Compact Domestic", href: "/products/compact-domestic-aatamaker", isExternal: false, isEnabled: true },
      { id: "h2-3", label: "Personalisation Studio", href: "/studio", isExternal: false, isEnabled: true },
    ],
  },
  { id: "h3", label: "Why CALVIN", href: "/#why-calvin", isExternal: false, isEnabled: true },
  { id: "h4", label: "How It Works", href: "/#how-it-works", isExternal: false, isEnabled: true },
  { id: "h5", label: "FAQ", href: "/#faq", isExternal: false, isEnabled: true },
  { id: "h6", label: "Contact", href: "/pages/contact", isExternal: false, isEnabled: true },
];

const defaultFooterColumns: FooterColumn[] = [
  {
    title: "Explore",
    links: [
      { id: "f1", label: "All Products", href: "/products", isExternal: false, isEnabled: true },
      { id: "f2", label: "Domestic Aatamaker", href: "/products/compact-domestic-aatamaker", isExternal: false, isEnabled: true },
      { id: "f3", label: "Customer Reviews", href: "/#reviews", isExternal: false, isEnabled: true },
      { id: "f4", label: "Milling Guide", href: "/#how-it-works", isExternal: false, isEnabled: true },
    ],
  },
  {
    title: "Customer Care",
    links: [
      { id: "f5", label: "Track Your Order", href: "/account/orders", isExternal: false, isEnabled: true },
      { id: "f6", label: "Shipping Policy", href: "/pages/shipping", isExternal: false, isEnabled: true },
      { id: "f7", label: "Return & Refund Policy", href: "/pages/returns", isExternal: false, isEnabled: true },
      { id: "f8", label: "Support & Warranty", href: "/pages/contact", isExternal: false, isEnabled: true },
    ],
  },
  {
    title: "Legal & Trust",
    links: [
      { id: "f9", label: "Privacy Policy", href: "/pages/privacy", isExternal: false, isEnabled: true },
      { id: "f10", label: "Terms of Service", href: "/pages/terms", isExternal: false, isEnabled: true },
    ],
  },
];

const defaultSocials: SocialLinks = {
  whatsapp: "https://wa.me/919876543210",
  instagram: "https://instagram.com/calvinaatamaker",
  facebook: "https://facebook.com/calvinaatamaker",
  youtube: "https://youtube.com/@calvinaatamaker",
};

export default function AdminNavigationPage() {
  const [activeTab, setActiveTab] = useState<"header" | "footer" | "socials">("header");
  const [headerLinks, setHeaderLinks] = useState<NavLink[]>(defaultHeaderLinks);
  const [footerColumns, setFooterColumns] = useState<FooterColumn[]>(defaultFooterColumns);
  const [socials, setSocials] = useState<SocialLinks>(defaultSocials);
  const [toast, setToast] = useState<{ message: string; variant: "success" | "error" | "info" } | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  // Link Dialog State
  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<{
    type: "header" | "footer";
    colIndex?: number;
    link?: NavLink;
    parentId?: string; // If adding/editing a child link
    childId?: string;
  } | null>(null);
  const [linkForm, setLinkForm] = useState({
    label: "",
    href: "",
    isExternal: false,
    isEnabled: true,
  });

  // Load from Supabase store_settings on mount
  const loadNavigation = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("store_settings")
        .select("value, setting_value")
        .eq("setting_key", "store_navigation_menus")
        .maybeSingle();

      if (!error && data) {
        const val = (data.value || data.setting_value) as Record<string, unknown>;
        if (val) {
          if (Array.isArray(val.headerLinks) && val.headerLinks.length > 0) {
            setHeaderLinks(val.headerLinks as NavLink[]);
          }
          if (Array.isArray(val.footerColumns) && val.footerColumns.length > 0) {
            setFooterColumns(val.footerColumns as FooterColumn[]);
          }
          if (val.socialLinks && typeof val.socialLinks === "object") {
            setSocials({ ...defaultSocials, ...(val.socialLinks as SocialLinks) });
          } else if (val.socials && typeof val.socials === "object") {
            setSocials({ ...defaultSocials, ...(val.socials as SocialLinks) });
          }
        }
      } else {
        // Fallback to local storage
        const saved = localStorage.getItem("calvin-navigation-settings");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.headerLinks) setHeaderLinks(parsed.headerLinks);
          if (parsed.footerColumns) setFooterColumns(parsed.footerColumns);
          if (parsed.socials) setSocials(parsed.socials);
        }
      }
    } catch {
      // Keep defaults
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNavigation();
  }, [loadNavigation]);

  // Header Link Reordering
  function handleMoveHeaderLink(index: number, direction: "up" | "down") {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= headerLinks.length) return;

    const updated = [...headerLinks];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);

    setHeaderLinks(updated);
    setIsDirty(true);
  }

  // Toggle Visibility
  function handleToggleHeaderVisibility(id: string) {
    setHeaderLinks((prev) =>
      prev.map((l) => (l.id === id ? { ...l, isEnabled: !l.isEnabled } : l))
    );
    setIsDirty(true);
  }

  // Toggle Child Visibility
  function handleToggleChildVisibility(parentId: string, childId: string) {
    setHeaderLinks((prev) =>
      prev.map((l) => {
        if (l.id !== parentId) return l;
        const children = (l.children || []).map((c) =>
          c.id === childId ? { ...c, isEnabled: !c.isEnabled } : c
        );
        return { ...l, children };
      })
    );
    setIsDirty(true);
  }

  // Open Dialog for Top-Level Link
  function handleOpenAddTopLink(type: "header" | "footer", colIndex?: number) {
    setEditingTarget({ type, colIndex });
    setLinkForm({ label: "", href: "/", isExternal: false, isEnabled: true });
    setIsLinkDialogOpen(true);
  }

  // Open Dialog for Child / Submenu Link
  function handleOpenAddChildLink(parentId: string) {
    setEditingTarget({ type: "header", parentId });
    setLinkForm({ label: "", href: "/products", isExternal: false, isEnabled: true });
    setIsLinkDialogOpen(true);
  }

  // Open Dialog for Editing Link
  function handleOpenEditLink(
    link: NavLink | NavChild,
    type: "header" | "footer",
    colIndex?: number,
    parentId?: string
  ) {
    if (parentId) {
      setEditingTarget({ type: "header", parentId, childId: link.id });
    } else {
      setEditingTarget({ type, colIndex, link: link as NavLink });
    }
    setLinkForm({
      label: link.label,
      href: link.href,
      isExternal: link.isExternal ?? false,
      isEnabled: link.isEnabled !== false,
    });
    setIsLinkDialogOpen(true);
  }

  // Save Link from Dialog
  function handleSaveLink() {
    if (!linkForm.label.trim() || !linkForm.href.trim()) {
      setToast({ message: "Label and Destination URL are required.", variant: "error" });
      return;
    }

    if (editingTarget?.type === "header") {
      if (editingTarget.parentId) {
        // Child link under parent
        setHeaderLinks((prev) =>
          prev.map((l) => {
            if (l.id !== editingTarget.parentId) return l;
            const currentChildren = l.children || [];
            if (editingTarget.childId) {
              // Edit child
              const updatedChildren = currentChildren.map((c) =>
                c.id === editingTarget.childId ? { ...c, ...linkForm } : c
              );
              return { ...l, children: updatedChildren };
            } else {
              // Add child
              const newChild: NavChild = {
                id: `sub-${Date.now()}`,
                ...linkForm,
              };
              return { ...l, children: [...currentChildren, newChild] };
            }
          })
        );
      } else if (editingTarget.link) {
        // Edit top-level header link
        setHeaderLinks((prev) =>
          prev.map((l) =>
            l.id === editingTarget.link?.id ? { ...l, ...linkForm } : l
          )
        );
      } else {
        // Add top-level header link
        const newLink: NavLink = {
          id: `h-${Date.now()}`,
          ...linkForm,
          children: [],
        };
        setHeaderLinks((prev) => [...prev, newLink]);
      }
    } else if (editingTarget?.type === "footer" && editingTarget.colIndex !== undefined) {
      const colIdx = editingTarget.colIndex;
      if (editingTarget.link) {
        // Edit footer link
        setFooterColumns((prev) => {
          const next = [...prev];
          next[colIdx].links = next[colIdx].links.map((l) =>
            l.id === editingTarget.link?.id ? { ...l, ...linkForm } : l
          );
          return next;
        });
      } else {
        // Add footer link
        const newLink: NavLink = {
          id: `f-${Date.now()}`,
          ...linkForm,
        };
        setFooterColumns((prev) => {
          const next = [...prev];
          next[colIdx].links = [...next[colIdx].links, newLink];
          return next;
        });
      }
    }

    setIsDirty(true);
    setIsLinkDialogOpen(false);
  }

  // Delete Link
  function handleDeleteLink(id: string, type: "header" | "footer", colIndex?: number, parentId?: string) {
    if (type === "header") {
      if (parentId) {
        setHeaderLinks((prev) =>
          prev.map((l) =>
            l.id === parentId
              ? { ...l, children: (l.children || []).filter((c) => c.id !== id) }
              : l
          )
        );
      } else {
        setHeaderLinks((prev) => prev.filter((l) => l.id !== id));
      }
    } else if (type === "footer" && colIndex !== undefined) {
      setFooterColumns((prev) => {
        const next = [...prev];
        next[colIndex].links = next[colIndex].links.filter((l) => l.id !== id);
        return next;
      });
    }
    setIsDirty(true);
  }

  // Publish All Navigation to Supabase & Storefront
  async function handlePublishAll() {
    if (saving) return;
    setSaving(true);
    try {
      const payload = {
        headerLinks,
        footerColumns,
        footerShopLinks: footerColumns[0]?.links || [],
        footerCompanyLinks: footerColumns[1]?.links || [],
        footerLegalLinks: footerColumns[2]?.links || [],
        socialLinks: socials,
        socials,
      };

      // 1. Persist to Supabase store_settings table first
      const { error } = await supabase.from("store_settings").upsert({
        setting_key: "store_navigation_menus",
        category: "navigation",
        description: "Header navigation links, 3-column footer links, and social channel URLs",
        value: payload,
        setting_value: payload,
        is_public: true,
        updated_at: new Date().toISOString(),
      });

      if (error) {
        throw error;
      }

      // 2. Sync to localStorage only after Supabase succeeds
      localStorage.setItem("calvin-navigation-settings", JSON.stringify(payload));
      localStorage.setItem("calvin-nav-menus", JSON.stringify(payload));
      window.dispatchEvent(new Event("calvin-nav-updated"));

      setIsDirty(false);
      setToast({
        message: "Navigation menus published successfully to Supabase and live storefront!",
        variant: "success",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error saving navigation to Supabase";
      setToast({ message: msg, variant: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex-1 min-w-0 p-5 sm:p-7 lg:p-10 max-w-[1400px] mx-auto w-full">
      <AdminHeader
        title="Navigation & Menus"
        subtitle="Manage the links customers see in your storefront header and footer."
        breadcrumbs={[{ label: "Storefront CMS" }, { label: "Navigation" }]}
        actions={
          <>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-xs hover:bg-stone-50 transition"
            >
              <ExternalLink size={14} />
              View Storefront
            </Link>

            <button
              onClick={handlePublishAll}
              disabled={saving}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs transition ${
                isDirty ? "bg-[#bf1e2e] hover:bg-[#a01824]" : "bg-stone-900 hover:bg-stone-800"
              }`}
            >
              <Save size={14} />
              {saving ? "Publishing to Supabase..." : isDirty ? "Publish Navigation *" : "Published"}
            </button>
          </>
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
          Loading current navigation settings from Supabase...
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 mb-6">
        <button
          type="button"
          onClick={() => setActiveTab("header")}
          className={`pb-3 px-3 text-xs font-bold transition border-b-2 flex items-center gap-2 ${
            activeTab === "header"
              ? "border-[#bf1e2e] text-[#bf1e2e]"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <FolderTree size={14} />
          Main Header & Dropdowns ({headerLinks.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("footer")}
          className={`pb-3 px-3 text-xs font-bold transition border-b-2 ${
            activeTab === "footer"
              ? "border-[#bf1e2e] text-[#bf1e2e]"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          Footer Columns ({footerColumns.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("socials")}
          className={`pb-3 px-3 text-xs font-bold transition border-b-2 ${
            activeTab === "socials"
              ? "border-[#bf1e2e] text-[#bf1e2e]"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          Social Channels & Links
        </button>
      </div>

      {/* TAB 1: Header Links & Dropdowns */}
      {activeTab === "header" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-500">
              Items displayed in the top storefront header bar. Add sub-items to create sleek dropdown menus:
            </p>
            <button
              type="button"
              onClick={() => handleOpenAddTopLink("header")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 px-3 py-1.5 text-xs font-semibold text-white transition"
            >
              <Plus size={13} /> Add Top Menu Item
            </button>
          </div>

          <div className="divide-y divide-stone-200/80 rounded-2xl border border-stone-200/80 bg-white overflow-hidden shadow-xs">
            {headerLinks.map((link, idx) => (
              <div key={link.id} className="p-3.5 hover:bg-stone-50/50 transition">
                {/* Top-Level Item Row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveHeaderLink(idx, "up")}
                        disabled={idx === 0}
                        title="Move Up"
                        className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-20"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveHeaderLink(idx, "down")}
                        disabled={idx === headerLinks.length - 1}
                        title="Move Down"
                        className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-20"
                      >
                        <ArrowDown size={13} />
                      </button>
                    </div>

                    <LinkIcon size={15} className="text-stone-400" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-stone-900">{link.label}</span>
                        {link.children && link.children.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200/60">
                            <ChevronDown size={11} /> {link.children.length} dropdown items
                          </span>
                        )}
                        {link.isExternal && (
                          <span className="text-[10px] font-mono text-stone-400">↗ new tab</span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-stone-400">{link.href}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleHeaderVisibility(link.id)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold transition ${
                        link.isEnabled
                          ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          : "bg-stone-100 text-stone-500 hover:bg-stone-200"
                      }`}
                      title={link.isEnabled ? "Hide from Storefront" : "Show on Storefront"}
                    >
                      {link.isEnabled ? <Eye size={12} /> : <EyeOff size={12} />}
                      {link.isEnabled ? "Visible" : "Hidden"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenAddChildLink(link.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-100 transition"
                      title="Add child menu link for dropdown"
                    >
                      <Plus size={11} /> Add Sub-item
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditLink(link, "header")}
                      className="p-1.5 text-stone-500 hover:text-stone-900 rounded-lg transition"
                      title="Edit Item"
                    >
                      <Pencil size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteLink(link.id, "header")}
                      className="p-1.5 text-stone-400 hover:text-rose-700 rounded-lg transition"
                      title="Remove Item"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Submenu / Child Links List */}
                {link.children && link.children.length > 0 && (
                  <div className="mt-3 ml-8 pl-3 border-l-2 border-stone-200/80 space-y-1.5">
                    {link.children.map((child) => (
                      <div
                        key={child.id}
                        className="flex items-center justify-between py-1 px-2.5 rounded-lg bg-stone-50/80 hover:bg-stone-100/70 transition text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <CornerDownRight size={13} className="text-stone-400" />
                          <span className="font-semibold text-stone-800">{child.label}</span>
                          <span className="font-mono text-[10px] text-stone-400">{child.href}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleChildVisibility(link.id, child.id)}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                              child.isEnabled ? "bg-emerald-100/80 text-emerald-800" : "bg-stone-200 text-stone-500"
                            }`}
                          >
                            {child.isEnabled ? "Active" : "Hidden"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditLink(child, "header", undefined, link.id)}
                            className="p-1 text-stone-400 hover:text-stone-700 rounded"
                            title="Edit Sub-item"
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLink(child.id, "header", undefined, link.id)}
                            className="p-1 text-stone-400 hover:text-rose-600 rounded"
                            title="Remove Sub-item"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 2: Footer Columns */}
      {activeTab === "footer" && (
        <section className="grid gap-6 md:grid-cols-3">
          {footerColumns.map((col, cIdx) => (
            <div key={col.title} className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-800">
                  {col.title}
                </span>
                <button
                  type="button"
                  onClick={() => handleOpenAddTopLink("footer", cIdx)}
                  className="p-1 text-stone-500 hover:text-stone-900 rounded transition"
                  title="Add Link to Column"
                >
                  <Plus size={15} />
                </button>
              </div>

              <div className="space-y-2 flex-1">
                {col.links.map((link) => (
                  <div
                    key={link.id}
                    className="flex items-center justify-between py-1.5 text-xs text-stone-700 hover:bg-stone-50 rounded px-1.5 transition"
                  >
                    <div className="truncate pr-2">
                      <span className="font-medium">{link.label}</span>
                      <p className="text-[10px] font-mono text-stone-400 truncate">{link.href}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEditLink(link, "footer", cIdx)}
                        className="p-1 text-stone-400 hover:text-stone-700"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLink(link.id, "footer", cIdx)}
                        className="p-1 text-stone-400 hover:text-rose-600"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* TAB 3: Social Links */}
      {activeTab === "socials" && (
        <section className="max-w-xl rounded-2xl border border-stone-200/80 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2 mb-2">
            <Share2 size={16} className="text-[#bf1e2e]" /> Official Brand Social Channels
          </h2>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
              WhatsApp Support Link
            </label>
            <input
              type="text"
              value={socials.whatsapp}
              onChange={(e) => {
                setSocials((p) => ({ ...p, whatsapp: e.target.value }));
                setIsDirty(true);
              }}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
              Instagram Handle URL
            </label>
            <input
              type="text"
              value={socials.instagram}
              onChange={(e) => {
                setSocials((p) => ({ ...p, instagram: e.target.value }));
                setIsDirty(true);
              }}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
              Facebook Page URL
            </label>
            <input
              type="text"
              value={socials.facebook}
              onChange={(e) => {
                setSocials((p) => ({ ...p, facebook: e.target.value }));
                setIsDirty(true);
              }}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
              YouTube Channel URL
            </label>
            <input
              type="text"
              value={socials.youtube}
              onChange={(e) => {
                setSocials((p) => ({ ...p, youtube: e.target.value }));
                setIsDirty(true);
              }}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-mono"
            />
          </div>
        </section>
      )}

      {/* Link Edit Dialog */}
      <AdminDialog
        isOpen={isLinkDialogOpen}
        onClose={() => setIsLinkDialogOpen(false)}
        title={
          editingTarget?.parentId
            ? editingTarget.childId
              ? "Edit Submenu Link"
              : "Add Submenu Link (Dropdown)"
            : editingTarget?.link
            ? "Edit Navigation Link"
            : "Add Navigation Link"
        }
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
              Link Label *
            </label>
            <input
              type="text"
              required
              value={linkForm.label}
              onChange={(e) => setLinkForm((p) => ({ ...p, label: e.target.value }))}
              placeholder="e.g. Domestic Flour Mills"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs outline-none focus:border-[#bf1e2e]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
              Destination URL *
            </label>
            <input
              type="text"
              required
              value={linkForm.href}
              onChange={(e) => setLinkForm((p) => ({ ...p, href: e.target.value }))}
              placeholder="e.g. /products or /pages/about"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-mono outline-none focus:border-[#bf1e2e]"
            />
          </div>

          <div className="space-y-2 pt-2">
            <label className="inline-flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={linkForm.isExternal}
                onChange={(e) => setLinkForm((p) => ({ ...p, isExternal: e.target.checked }))}
                className="h-4 w-4 rounded text-[#bf1e2e]"
              />
              Open in new tab
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-stone-700 cursor-pointer block">
              <input
                type="checkbox"
                checked={linkForm.isEnabled}
                onChange={(e) => setLinkForm((p) => ({ ...p, isEnabled: e.target.checked }))}
                className="h-4 w-4 rounded text-[#bf1e2e]"
              />
              Link is visible
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsLinkDialogOpen(false)}
              className="rounded-xl border border-stone-200 px-3.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveLink}
              className="rounded-xl bg-[#bf1e2e] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#a01824]"
            >
              Save Link
            </button>
          </div>
        </div>
      </AdminDialog>

      {/* Live Unsaved Navigation Preview */}
      <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs space-y-5">
        <div>
          <h2 className="text-sm font-bold text-stone-900">
            Live Storefront Preview (Unsaved State)
          </h2>
          <p className="text-xs text-stone-500">
            Preview how visible links appear on desktop, mobile, and footer. Hidden links are omitted. Previewing does not publish changes.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Desktop Header Preview */}
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Desktop Header Preview
            </p>
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3">
              <span className="font-bold text-sm tracking-tight text-stone-900 mr-2">
                CALVIN
              </span>
              {headerLinks
                .filter((l) => l.isEnabled)
                .map((link) => {
                  const visibleChildren = (link.children || []).filter((c) => c.isEnabled);
                  return (
                    <div key={link.id} className="relative group">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-700">
                        {link.label}
                        {visibleChildren.length > 0 && (
                          <ChevronDown size={12} className="text-stone-400" />
                        )}
                      </span>
                      {visibleChildren.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1.5 pl-2 border-l border-stone-200">
                          {visibleChildren.map((c) => (
                            <span
                              key={c.id}
                              className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-600"
                            >
                              {c.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Mobile Drawer Preview */}
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Mobile Menu Preview
            </p>
            <div className="max-w-[280px] rounded-xl border border-stone-200 bg-white p-3 space-y-2">
              {headerLinks
                .filter((l) => l.isEnabled)
                .map((link) => {
                  const visibleChildren = (link.children || []).filter((c) => c.isEnabled);
                  return (
                    <div key={link.id} className="border-b border-stone-100 pb-1.5 last:border-0 last:pb-0">
                      <div className="flex items-center justify-between text-xs font-semibold text-stone-800">
                        <span>{link.label}</span>
                        <span className="text-[10px] font-mono text-stone-400">{link.href}</span>
                      </div>
                      {visibleChildren.length > 0 && (
                        <div className="mt-1 pl-3 space-y-0.5">
                          {visibleChildren.map((c) => (
                            <div key={c.id} className="text-[11px] text-stone-500">
                              ↳ {c.label}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Footer Links Preview */}
        <div className="rounded-xl border border-stone-200 bg-stone-900 p-4 text-stone-200 space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Footer Columns Preview
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            {footerColumns.map((col, idx) => (
              <div key={idx} className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-white">
                  {col.title}
                </p>
                <ul className="space-y-1 text-xs text-stone-400">
                  {col.links
                    .filter((l) => l.isEnabled)
                    .map((l) => (
                      <li key={l.id}>{l.label}</li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
