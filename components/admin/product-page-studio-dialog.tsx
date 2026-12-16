"use client";

import { ImageFieldWithUpload } from "@/components/admin/hero-studio-utils";
import {
  WarrantyCoverageEditor,
  getNormalizedWarrantyCoverage,
} from "@/components/admin/warranty-coverage-editor";
import { KeyFeaturesEditor } from "@/components/admin/key-features-editor";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  type ProductStudioConfig,
  type EngineeringHighlight,
  type GrindingCapability,
  type IncludedAccessory,
  type TechnicalSpecField,
  type ProductFaqItem,
  getDefaultProductStudioConfig,
} from "@/types/product-studio";
import {
  loadProductStudioConfig,
  saveProductStudioConfig,
} from "@/lib/product-studio-client";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Grid,
  Info,
  Layers,
  LoaderCircle,
  Monitor,
  Package,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Wheat,
  X,
} from "lucide-react";

interface ProductPageStudioDialogProps {
  isOpen: boolean;
  onClose: () => void;
  product: {
    id: string;
    name: string;
    slug: string;
    sku?: string | null;
    price: number;
    compare_at_price?: number | null;
    stock_quantity: number;
    short_description?: string | null;
    description?: string;
    dimensions_cm?: Record<string, string | null>;
    weight_kg?: number | null;
    is_customisable?: boolean;
    product_images?: Array<{
      id: string;
      storage_path: string;
      alt_text?: string | null;
      is_primary: boolean;
      sort_order: number;
    }>;
  } | null;
  onSaved?: (config: ProductStudioConfig) => void;
}

type StudioTab =
  | "sections"
  | "keyFeatures"
  | "description"
  | "highlights"
  | "capabilities"
  | "accessories"
  | "specifications"
  | "confidence"
  | "faqs"
  | "external"
  | "options"
  | "preview";

export function ProductPageStudioDialog({
  isOpen,
  onClose,
  product,
  onSaved,
}: ProductPageStudioDialogProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>("sections");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [config, setConfig] = useState<ProductStudioConfig | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{
    type: "idle" | "success" | "error";
    message: string;
  }>({ type: "idle", message: "" });

  // Load config whenever dialog opens for a product
  useEffect(() => {
    if (!isOpen || !product) {
      setConfig(null);
      setSaveStatus({ type: "idle", message: "" });
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    loadProductStudioConfig(product.id, {
      id: product.id,
      name: product.name,
      dimensions_cm: product.dimensions_cm,
      weight_kg: product.weight_kg,
      sku: product.sku,
    })
      .then((cfg) => {
        if (isMounted) {
          setConfig(cfg);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load studio config:", err);
        if (isMounted) {
          setConfig(getDefaultProductStudioConfig(product));
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, product]);

  if (!isOpen || !product) return null;

  async function handleSave() {
    if (!config || !product) return;
    setIsSaving(true);
    setSaveStatus({ type: "idle", message: "" });

    const res = await saveProductStudioConfig(product.id, config);
    setIsSaving(false);

    if (res.success && res.config) {
      setConfig(res.config);
      setSaveStatus({
        type: "success",
        message: "Studio configuration successfully saved and published to storefront!",
      });
      if (onSaved) onSaved(res.config);
    } else {
      setSaveStatus({
        type: "error",
        message: res.error || "Failed to save configuration.",
      });
    }
  }

  function handleResetToDefaults() {
    if (!product) return;
    if (confirm("Reset all section content and settings for this product to baseline defaults?")) {
      const def = getDefaultProductStudioConfig(product);
      setConfig(def);
      setSaveStatus({
        type: "idle",
        message: "Reset to default configuration. Click Save to publish.",
      });
    }
  }

  // --- Helpers for repeatable items ---
  function updateSection(key: keyof ProductStudioConfig["sections"], updates: Partial<ProductStudioConfig["sections"][keyof ProductStudioConfig["sections"]]>) {
    if (!config) return;
    setConfig({
      ...config,
      sections: {
        ...config.sections,
        [key]: {
          ...config.sections[key],
          ...updates,
        },
      },
    });
  }

  // Highlight actions
  function addHighlight() {
    if (!config) return;
    const newHl: EngineeringHighlight = {
      id: `hl-${Date.now()}`,
      iconName: "Disc",
      title: "New Engineering Feature",
      description: "Detailed operational metric or precision craftsmanship description.",
      tag: "Feature Tag",
      sortOrder: config.highlights.length + 1,
      isActive: true,
    };
    setConfig({ ...config, highlights: [...config.highlights, newHl] });
  }

  function updateHighlight(index: number, updates: Partial<EngineeringHighlight>) {
    if (!config) return;
    const next = [...config.highlights];
    next[index] = { ...next[index], ...updates };
    setConfig({ ...config, highlights: next });
  }

  function deleteHighlight(index: number) {
    if (!config) return;
    const next = config.highlights.filter((_, i) => i !== index);
    setConfig({ ...config, highlights: next });
  }

  function moveHighlight(index: number, direction: "up" | "down") {
    if (!config) return;
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= config.highlights.length) return;
    const next = [...config.highlights];
    const temp = next[index];
    next[index] = next[target];
    next[target] = temp;
    next.forEach((item, idx) => {
      item.sortOrder = idx + 1;
    });
    setConfig({ ...config, highlights: next });
  }

  // Capability actions
  function addCapability() {
    if (!config) return;
    const newCap: GrindingCapability = {
      id: `cap-${Date.now()}`,
      name: "New Grain or Spice",
      category: "Grains",
      description: "Description of milling output, recommended sieve, and culinary usage.",
      iconName: "Wheat",
      sortOrder: config.capabilities.length + 1,
      isActive: true,
    };
    setConfig({ ...config, capabilities: [...config.capabilities, newCap] });
  }

  function updateCapability(index: number, updates: Partial<GrindingCapability>) {
    if (!config) return;
    const next = [...config.capabilities];
    next[index] = { ...next[index], ...updates };
    setConfig({ ...config, capabilities: next });
  }

  function deleteCapability(index: number) {
    if (!config) return;
    const next = config.capabilities.filter((_, i) => i !== index);
    setConfig({ ...config, capabilities: next });
  }

  // Accessory actions
  function addAccessory() {
    if (!config) return;
    const newAcc: IncludedAccessory = {
      id: `acc-${Date.now()}`,
      title: "New Included Item",
      description: "Specification and material grade of this included accessory.",
      quantityBadge: "1 Unit",
      iconName: "Package",
      sortOrder: config.accessories.length + 1,
      isActive: true,
    };
    setConfig({ ...config, accessories: [...config.accessories, newAcc] });
  }

  function updateAccessory(index: number, updates: Partial<IncludedAccessory>) {
    if (!config) return;
    const next = [...config.accessories];
    next[index] = { ...next[index], ...updates };
    setConfig({ ...config, accessories: next });
  }

  function deleteAccessory(index: number) {
    if (!config) return;
    const next = config.accessories.filter((_, i) => i !== index);
    setConfig({ ...config, accessories: next });
  }

  // Custom Spec actions
  function addSpec() {
    if (!config) return;
    const newSpec: TechnicalSpecField = {
      id: `spec-${Date.now()}`,
      label: "Technical Attribute",
      value: "Specification Value",
      unit: "",
      category: "General",
      sortOrder: config.customSpecs.length + 1,
      isActive: true,
    };
    setConfig({ ...config, customSpecs: [...config.customSpecs, newSpec] });
  }

  function updateSpec(index: number, updates: Partial<TechnicalSpecField>) {
    if (!config) return;
    const next = [...config.customSpecs];
    next[index] = { ...next[index], ...updates };
    setConfig({ ...config, customSpecs: next });
  }

  function deleteSpec(index: number) {
    if (!config) return;
    const next = config.customSpecs.filter((_, i) => i !== index);
    setConfig({ ...config, customSpecs: next });
  }

  // FAQ actions
  function addFaq() {
    if (!config) return;
    const newFaq: ProductFaqItem = {
      id: `faq-${Date.now()}`,
      question: "Frequently asked question regarding operation or maintenance?",
      answer: "Clear, factual, and helpful guidance for the customer.",
      sortOrder: config.faqs.length + 1,
      isActive: true,
    };
    setConfig({ ...config, faqs: [...config.faqs, newFaq] });
  }

  function updateFaq(index: number, updates: Partial<ProductFaqItem>) {
    if (!config) return;
    const next = [...config.faqs];
    next[index] = { ...next[index], ...updates };
    setConfig({ ...config, faqs: next });
  }

  function deleteFaq(index: number) {
    if (!config) return;
    const next = config.faqs.filter((_, i) => i !== index);
    setConfig({ ...config, faqs: next });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-3 sm:p-6 overflow-hidden">
      <div className="relative flex flex-col w-full max-w-7xl h-[92vh] max-h-[950px] bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden">
        {/* Studio Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-[#FAF7F2] shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center h-10 w-10 rounded-2xl bg-red-700 text-white shadow-xs">
              <Sliders size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-stone-900">Product Page Studio</h3>
                <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-800">
                  {product.name}
                </span>
              </div>
              <p className="text-xs text-stone-500">
                Customizing section hierarchy, engineering cards, accessories, and specs for /products/{product.slug}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={`/products/${product.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 bg-white hover:bg-stone-50 transition"
            >
              <ExternalLink size={14} />
              View Live Storefront
            </Link>

            <button
              type="button"
              onClick={handleResetToDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition"
              title="Reset to default template"
            >
              <RefreshCw size={13} />
              Reset Defaults
            </button>

            <button
              type="button"
              disabled={isSaving || isLoading || !config}
              onClick={handleSave}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-bold shadow-xs transition disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <LoaderCircle size={14} className="animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <Save size={14} />
                  Save &amp; Publish
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 transition"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Save Status Banner */}
        {saveStatus.message && (
          <div
            className={`px-6 py-2.5 text-xs font-medium flex items-center justify-between border-b ${
              saveStatus.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-red-50 text-red-800 border-red-200"
            }`}
          >
            <div className="flex items-center gap-2">
              {saveStatus.type === "success" ? (
                <Check size={15} className="text-emerald-600" />
              ) : (
                <AlertCircle size={15} className="text-red-600" />
              )}
              <span>{saveStatus.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setSaveStatus({ type: "idle", message: "" })}
              className="text-stone-400 hover:text-stone-700"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Studio Body: Left Nav + Editor Content */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Navigation Sidebar */}
          <div className="w-56 shrink-0 border-r border-stone-200 bg-stone-50/70 p-3 flex flex-col gap-1 overflow-y-auto">
            <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-stone-400">
              Studio Editors
            </div>

            {[
              { id: "sections", label: "Sections & Layout", icon: Layers },
              { id: "keyFeatures", label: "Product Key Features", icon: Sparkles },
              { id: "description", label: "Description", icon: Info },
              { id: "accessories", label: "Included in Box", icon: Package },
              { id: "specifications", label: "Technical Specifications", icon: Grid },
              { id: "confidence", label: "Warranty & Service", icon: ShieldCheck },
              { id: "faqs", label: "Product FAQs", icon: Info },
              { id: "external", label: "External Shopping & Contact", icon: ExternalLink },
              { id: "options", label: "Product Options", icon: Sliders },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as StudioTab)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                    isActive
                      ? "bg-white text-stone-900 shadow-xs border border-stone-200/80 font-bold"
                      : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
                  }`}
                >
                  <Icon size={15} className={isActive ? "text-red-700" : "text-stone-400"} />
                  {tab.label}
                </button>
              );
            })}

            <div className="mt-4 pt-4 border-t border-stone-200">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                Live Preview
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("preview")}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                  activeTab === "preview"
                    ? "bg-white text-stone-900 shadow-xs border border-stone-200/80 font-bold"
                    : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
                }`}
              >
                <Monitor size={15} className={activeTab === "preview" ? "text-red-700" : "text-stone-400"} />
                Storefront Preview
              </button>
            </div>
          </div>

          {/* Main Work Area */}
          <div className="flex-1 overflow-y-auto p-6 bg-white">
            {isLoading || !config ? (
              <div className="flex flex-col items-center justify-center h-64 text-stone-400">
                <LoaderCircle size={28} className="animate-spin text-red-700" />
                <p className="mt-3 text-xs">Loading studio configuration…</p>
              </div>
            ) : (
              <>
                {/* TAB 1: SECTIONS & LAYOUT */}
                {activeTab === "sections" && (
                  <div className="space-y-6 max-w-4xl">
                    <div>
                      <h4 className="text-sm font-bold text-stone-900">Product Sections &amp; Hierarchy</h4>
                      <p className="text-xs text-stone-500 mt-1">
                        Control which sections are displayed on /products/{product.slug}, edit titles, and configure display order.
                      </p>
                    </div>

                    <div className="space-y-3">
                      {[
                        {
                          key: "hero",
                          name: "1. Description",
                          explanation: "Product introduction, Engineering & Design, and Milling Capabilities.",
                          isEnabled: config.sections.hero?.isEnabled ?? true,
                          toggle: (val: boolean) => updateSection("hero", { isEnabled: val }),
                        },
                        {
                          key: "specifications",
                          name: "2. Technical Specifications",
                          explanation: "Dimensions, motor, chamber, cutter, and Admin-highlighted specs.",
                          isEnabled: config.sections.specifications.isEnabled,
                          toggle: (val: boolean) => updateSection("specifications", { isEnabled: val }),
                        },
                        {
                          key: "accessories",
                          name: "3. Included in Box",
                          explanation: "Standard accessories and items included with the machine.",
                          isEnabled: config.sections.accessories.isEnabled,
                          toggle: (val: boolean) => updateSection("accessories", { isEnabled: val }),
                        },
                        {
                          key: "confidence",
                          name: "4. Warranty & Service",
                          explanation: "What's Covered, What's Not Covered, and Please Note service policies.",
                          isEnabled: config.sections.confidence.isEnabled,
                          toggle: (val: boolean) => updateSection("confidence", { isEnabled: val }),
                        },
                        {
                          key: "faqs",
                          name: "5. Product FAQs",
                          explanation: "Frequently asked questions and answers for this model.",
                          isEnabled: config.sections.faqs.isEnabled,
                          toggle: (val: boolean) => updateSection("faqs", { isEnabled: val }),
                        },
                        {
                          key: "reviews",
                          name: "6. Customer Reviews",
                          explanation: "Verified customer ratings and reviews.",
                          isEnabled: true,
                          toggle: null,
                        },
                      ].map((sec) => (
                        <div
                          key={sec.key}
                          className="flex items-center justify-between p-4 rounded-2xl border border-stone-200 bg-[#FAF7F2] hover:border-stone-300 transition"
                        >
                          <div>
                            <div className="font-bold text-sm text-stone-900">{sec.name}</div>
                            <p className="text-xs text-stone-500 mt-0.5">{sec.explanation}</p>
                          </div>

                          <div className="flex items-center gap-3">
                            {sec.toggle ? (
                              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-stone-700">
                                <input
                                  type="checkbox"
                                  checked={sec.isEnabled}
                                  onChange={(e) => sec.toggle!(e.target.checked)}
                                  className="h-4 w-4 rounded border-stone-300 text-red-700 focus:ring-red-600"
                                />
                                {sec.isEnabled ? "Show on Product Page" : "Hidden"}
                              </label>
                            ) : (
                              <span className="text-xs font-medium text-stone-500">Always Available</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 border-t border-stone-200">
                      <h5 className="text-xs font-bold text-stone-800 uppercase tracking-wider mb-3">
                        Product Header Pill &amp; Badge Text
                      </h5>
                      <div className="max-w-md">
                        <label className="block text-xs font-medium text-stone-700 mb-1">
                          Eyebrow Tagline
                        </label>
                        <input
                          type="text"
                          value={config.badgeText ?? ""}
                          onChange={(e) => setConfig({ ...config, badgeText: e.target.value })}
                          className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs text-stone-900 focus:border-red-600 focus:outline-hidden"
                          placeholder="e.g. PREMIUM DOMESTIC APPLIANCE"
                        />
                        <p className="text-[11px] text-stone-400 mt-1">
                          Displays above the product title in subtle crimson lettering.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB: KEY FEATURES */}
                {activeTab === "keyFeatures" && (
                  <KeyFeaturesEditor
                    features={config.keyFeatures ?? []}
                    onChange={(nextFeatures) =>
                      setConfig({ ...config, keyFeatures: nextFeatures })
                    }
                  />
                )}

                {/* TAB: DESCRIPTION (Product Description + Engineering & Design + Milling Capabilities) */}
                {activeTab === "description" && (
                  <div className="space-y-6 max-w-4xl">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-stone-900">
                          Description &amp; Editorial Content
                        </h4>
                        <p className="text-xs text-stone-500 mt-1">
                          Manage the Product Description, Engineering &amp; Design, and Milling Capabilities subsections shown in the Description tab.
                        </p>
                      </div>
                      {product.slug === "nature-luxe-b887da" && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfig({
                              ...config,
                              descriptionContent: {
                                title: "Nature Luxe Aatamaker — Elegance Meets Everyday Freshness",
                                introduction:
                                  "Make your kitchen feel more personal with the Nature Luxe Aatamaker. Featuring distinctive floral-inspired styling, it brings together the beauty of thoughtful design and the convenience of home flour milling.",
                                isDraft: true,
                                subsections: [
                                  {
                                    id: "nl-1",
                                    heading: "Freshness for Your Everyday Kitchen",
                                    body: "Enjoy the flexibility of grinding your preferred grains at home and preparing fresh flour for your family's everyday meals.",
                                    isEnabled: true,
                                    sortOrder: 1,
                                  },
                                  {
                                    id: "nl-2",
                                    heading: "Designed to Feel Personal",
                                    body: "Nature Luxe brings an expressive design to your kitchen. Explore the personalisation options available for this model and create an Aatamaker that reflects your style.",
                                    isEnabled: true,
                                    sortOrder: 2,
                                  },
                                  {
                                    id: "nl-3",
                                    heading: "A Beautiful Fit for Your Home",
                                    body: "More than an everyday kitchen appliance, Nature Luxe is designed to combine functionality with a distinctive visual presence.",
                                    isEnabled: true,
                                    sortOrder: 3,
                                  },
                                ],
                              },
                            })
                          }
                          className="rounded-xl border border-[#C82026]/30 bg-[#FFF8F7] px-3 py-1.5 text-xs font-semibold text-[#C82026] hover:bg-[#C82026]/10 transition"
                        >
                          Load Nature Luxe Draft
                        </button>
                      )}
                    </div>

                    <div className="rounded-2xl border border-stone-200 bg-[#FAF7F2] p-4 space-y-3">
                      <div className="text-xs font-bold uppercase tracking-wider text-stone-700">
                        PRODUCT DESCRIPTION
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                          Headline
                        </label>
                        <input
                          type="text"
                          value={config.descriptionContent?.title ?? ""}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              descriptionContent: {
                                ...config.descriptionContent,
                                title: e.target.value,
                              },
                            })
                          }
                          placeholder="e.g. A thoughtful addition to your everyday kitchen."
                          className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                          Introduction
                        </label>
                        <textarea
                          rows={3}
                          value={config.descriptionContent?.introduction ?? ""}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              descriptionContent: {
                                ...config.descriptionContent,
                                introduction: e.target.value,
                              },
                            })
                          }
                          placeholder="Product introduction..."
                          className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-900"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveTab("highlights")}
                        className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:border-stone-300"
                      >
                        Manage Engineering &amp; Design ({config.highlights.length}) →
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("capabilities")}
                        className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:border-stone-300"
                      >
                        Manage Milling Capabilities ({config.capabilities.length}) →
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 2: ENGINEERING HIGHLIGHTS */}
                {activeTab === "highlights" && (
                  <div className="space-y-6 max-w-4xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-stone-900">Engineering &amp; Craftsmanship Cards</h4>
                        <p className="text-xs text-stone-500 mt-1">
                          Highlight technical superiority like stone chakra material, high-torque copper motor, and safety mechanisms.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addHighlight}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-black transition"
                      >
                        <Plus size={14} />
                        Add Feature Card
                      </button>
                    </div>

                    <div className="space-y-4">
                      {config.highlights.map((hl, idx) => (
                        <div
                          key={hl.id}
                          className="p-4 rounded-2xl border border-stone-200 bg-[#FAF7F2] space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="h-6 w-6 rounded-full bg-red-100 text-red-800 flex items-center justify-center text-xs font-bold">
                                {idx + 1}
                              </span>
                              <input
                                type="text"
                                value={hl.title}
                                onChange={(e) => updateHighlight(idx, { title: e.target.value })}
                                className="font-bold text-sm bg-white border border-stone-200 rounded-lg px-2.5 py-1 text-stone-900 focus:outline-hidden focus:border-red-600"
                                placeholder="Feature Heading"
                              />
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => moveHighlight(idx, "up")}
                                disabled={idx === 0}
                                className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                              >
                                <ArrowUp size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveHighlight(idx, "down")}
                                disabled={idx === config.highlights.length - 1}
                                className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                              >
                                <ArrowDown size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteHighlight(idx)}
                                className="p-1 text-red-500 hover:text-red-700"
                                title="Delete card"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <ImageFieldWithUpload
                              label="Background Image (Optional)"
                              value={hl.backgroundImage || ""}
                              onChange={(val: string) => updateHighlight(idx, { backgroundImage: val })}
                            />
                            {hl.backgroundImage && (
                              <button
                                type="button"
                                onClick={() => updateHighlight(idx, { backgroundImage: "" })}
                                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
                              >
                                Remove Background Image
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                                Tag / Pill
                              </label>
                              <input
                                type="text"
                                value={hl.tag ?? ""}
                                onChange={(e) => updateHighlight(idx, { tag: e.target.value })}
                                className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-900 focus:border-red-600 focus:outline-hidden"
                                placeholder="e.g. Cold Grinding"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                                Icon Type
                              </label>
                              <select
                                value={hl.iconName}
                                onChange={(e) => updateHighlight(idx, { iconName: e.target.value })}
                                className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-900 focus:border-red-600 focus:outline-hidden"
                              >
                                <option value="none">None (No Icon)</option>
                                <option value="Disc">Disc (Stone Chakki)</option>
                                <option value="Zap">Zap (Copper Motor)</option>
                                <option value="ShieldCheck">ShieldCheck (Safety Sensor)</option>
                                <option value="Box">Box (Cabinetry)</option>
                                <option value="Wheat">Wheat (Grain Flow)</option>
                                <option value="Sparkles">Sparkles (Quality)</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                              Description
                            </label>
                            <textarea
                              rows={2}
                              value={hl.description}
                              onChange={(e) => updateHighlight(idx, { description: e.target.value })}
                              className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-900 focus:border-red-600 focus:outline-hidden"
                              placeholder="Describe engineering advantage and customer benefit..."
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 3: MILLING CAPABILITIES */}
                {activeTab === "capabilities" && (
                  <div className="space-y-6 max-w-4xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-stone-900">Supported Grains &amp; Spices</h4>
                        <p className="text-xs text-stone-500 mt-1">
                          Display verified milling capabilities for wheat, millets (bajra, jowar), pulses (besan), and dry spices.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addCapability}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-black transition"
                      >
                        <Plus size={14} />
                        Add Grain / Spice
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {config.capabilities.map((cap, idx) => (
                        <div
                          key={cap.id}
                          className="p-4 rounded-2xl border border-stone-200 bg-[#FAF7F2] space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <select
                              value={cap.category}
                              onChange={(e) =>
                                updateCapability(idx, {
                                  category: e.target.value as GrindingCapability["category"],
                                })
                              }
                              className="rounded-md bg-stone-200 px-2 py-0.5 text-[11px] font-bold text-stone-700 border-none"
                            >
                              <option value="Grains">Grains</option>
                              <option value="Millets">Millets</option>
                              <option value="Pulses">Pulses</option>
                              <option value="Spices">Spices</option>
                              <option value="General">General</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => deleteCapability(idx)}
                              className="p-1 text-red-500 hover:text-red-700"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>

                          <div>
                            <input
                              type="text"
                              value={cap.name}
                              onChange={(e) => updateCapability(idx, { name: e.target.value })}
                              className="w-full font-bold text-xs bg-white border border-stone-200 rounded-lg px-2.5 py-1 text-stone-900 focus:outline-hidden focus:border-red-600"
                              placeholder="Grain Name (e.g. Whole Wheat)"
                            />
                          </div>

                          <div>
                            <textarea
                              rows={2}
                              value={cap.description}
                              onChange={(e) => updateCapability(idx, { description: e.target.value })}
                              className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-stone-700 focus:border-red-600 focus:outline-hidden"
                              placeholder="Output flour texture and culinary usage..."
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 4: INCLUDED IN BOX */}
                {activeTab === "accessories" && (
                  <div className="space-y-6 max-w-4xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-stone-900">Included in the Box Accessories</h4>
                        <p className="text-xs text-stone-500 mt-1">
                          List verified included items (stainless steel sieves, brush, container ring, manual).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addAccessory}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-black transition"
                      >
                        <Plus size={14} />
                        Add Accessory
                      </button>
                    </div>

                    <div className="space-y-3">
                      {config.accessories.map((acc, idx) => (
                        <div
                          key={acc.id}
                          className="p-3 rounded-2xl border border-stone-200 bg-[#FAF7F2] flex items-center justify-between gap-4"
                        >
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={acc.title}
                                onChange={(e) => updateAccessory(idx, { title: e.target.value })}
                                className="font-bold text-xs bg-white border border-stone-200 rounded px-2 py-1 text-stone-900 focus:outline-hidden w-64"
                                placeholder="Item Title"
                              />
                              <input
                                type="text"
                                value={acc.quantityBadge ?? ""}
                                onChange={(e) => updateAccessory(idx, { quantityBadge: e.target.value })}
                                className="text-[11px] font-semibold bg-white border border-stone-200 rounded px-2 py-1 text-stone-700 w-28"
                                placeholder="Qty / Set"
                              />
                            </div>
                            <input
                              type="text"
                              value={acc.description}
                              onChange={(e) => updateAccessory(idx, { description: e.target.value })}
                              className="w-full text-xs bg-white border border-stone-200 rounded px-2 py-1 text-stone-600 focus:outline-hidden"
                              placeholder="Item description and food-grade specification"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => deleteAccessory(idx)}
                            className="p-1 text-red-500 hover:text-red-700"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 5: TECHNICAL SPECS */}
                {activeTab === "specifications" && (
                  <div className="space-y-6 max-w-4xl">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-stone-900">Technical Specifications Manager</h4>
                        <p className="text-xs text-stone-500 mt-1">
                          Physical dimensions ({product.dimensions_cm?.height ?? 88}×{product.dimensions_cm?.width ?? 48}×{product.dimensions_cm?.depth ?? 34} cm) are included automatically. Add, reorder, or highlight specifications below.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addSpec}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-black transition"
                      >
                        <Plus size={14} />
                        + Add Specification
                      </button>
                    </div>

                    <div className="space-y-3">
                      {config.customSpecs.map((spec, idx) => (
                        <div
                          key={spec.id}
                          className={`p-3.5 rounded-xl border transition ${
                            spec.isActive
                              ? "border-stone-200 bg-[#FAF7F2]"
                              : "border-stone-200/70 bg-stone-50 opacity-70"
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-2.5">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  if (idx === 0) return;
                                  const next = [...config.customSpecs];
                                  [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                  setConfig({
                                    ...config,
                                    customSpecs: next.map((s, i) => ({ ...s, sortOrder: i + 1 })),
                                  });
                                }}
                                className="p-1 rounded border border-stone-200 bg-white text-stone-600 hover:text-stone-900 disabled:opacity-30"
                                title="Move Up"
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === config.customSpecs.length - 1}
                                onClick={() => {
                                  if (idx === config.customSpecs.length - 1) return;
                                  const next = [...config.customSpecs];
                                  [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                                  setConfig({
                                    ...config,
                                    customSpecs: next.map((s, i) => ({ ...s, sortOrder: i + 1 })),
                                  });
                                }}
                                className="p-1 rounded border border-stone-200 bg-white text-stone-600 hover:text-stone-900 disabled:opacity-30"
                                title="Move Down"
                              >
                                <ArrowDown size={12} />
                              </button>
                            </div>

                            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={spec.isActive}
                                onChange={(e) => updateSpec(idx, { isActive: e.target.checked })}
                                className="rounded border-stone-300 text-[#C82026] focus:ring-[#C82026]"
                              />
                              <span>Enabled</span>
                            </label>

                            <div className="ml-auto flex items-center gap-2">
                              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(spec.isHighlighted)}
                                  onChange={(e) => updateSpec(idx, { isHighlighted: e.target.checked })}
                                  className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-700"
                                />
                                <span>Display Highlight Badge</span>
                              </label>
                              <button
                                type="button"
                                onClick={() => deleteSpec(idx)}
                                className="p-1.5 rounded text-red-500 hover:bg-red-50 hover:text-red-700"
                                title="Delete Specification"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>

                          <div className="mt-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                            <div className="sm:col-span-4">
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                                Specification Name
                              </label>
                              <input
                                type="text"
                                value={spec.label}
                                onChange={(e) => updateSpec(idx, { label: e.target.value })}
                                className="w-full text-xs font-semibold bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-stone-900"
                                placeholder="e.g. Motor"
                              />
                            </div>
                            <div className="sm:col-span-5">
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                                Specification Value
                              </label>
                              <input
                                type="text"
                                value={spec.value}
                                onChange={(e) => updateSpec(idx, { value: e.target.value })}
                                className="w-full text-xs bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-stone-800"
                                placeholder="e.g. 1 HP, 2880 RPM, 100% copper winding"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                                Badge Text
                              </label>
                              <input
                                type="text"
                                value={spec.badgeText ?? ""}
                                onChange={(e) => updateSpec(idx, { badgeText: e.target.value })}
                                className="w-full text-xs bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-stone-800"
                                placeholder="e.g. Premium Motor"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Live Preview */}
                    <div className="rounded-xl border border-[#E8E2D9] bg-white p-4">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-3">
                        Customer Tab Preview
                      </div>
                      <div className="divide-y divide-[#E8E2D9] border-t border-b border-[#E8E2D9]">
                        {config.customSpecs
                          .filter((s) => s.isActive)
                          .map((spec) => (
                            <div
                              key={spec.id}
                              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 py-2.5 text-xs"
                            >
                              <span className="font-semibold text-[#242424] sm:w-[34%]">{spec.label || "Untitled"}</span>
                              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                                {spec.isHighlighted ? (
                                  <span className="inline-flex flex-wrap items-center gap-1.5 rounded-md bg-[#EAF6EF] px-2 py-0.5 font-medium text-[#14532D]">
                                    <span>{spec.value}</span>
                                    {spec.badgeText && (
                                      <span className="rounded-full bg-[#15803D] px-2 py-0.5 text-[10px] font-semibold text-white">
                                        {spec.badgeText}
                                      </span>
                                    )}
                                  </span>
                                ) : (
                                  <>
                                    <span className="text-[#5E5854]">{spec.value}</span>
                                    {spec.badgeText && (
                                      <span className="rounded-full border border-[#E8E2D9] bg-[#FBF8F4] px-2 py-0.5 text-[10px] font-semibold text-[#242424]">
                                        {spec.badgeText}
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 6: CONFIDENCE & WARRANTY */}
                {activeTab === "confidence" && (
                  <WarrantyCoverageEditor
                    value={getNormalizedWarrantyCoverage(config.warrantyCoverage)}
                    warrantyNotice={config.warrantyNotice}
                    shippingNotice={config.shippingNotice}
                    onChange={(nextCoverage) =>
                      setConfig({ ...config, warrantyCoverage: nextCoverage })
                    }
                    onWarrantyNoticeChange={(val) =>
                      setConfig({ ...config, warrantyNotice: val })
                    }
                    onShippingNoticeChange={(val) =>
                      setConfig({ ...config, shippingNotice: val })
                    }
                  />
                )}

                {/* TAB 7: FAQS */}
                {activeTab === "faqs" && (
                  <div className="space-y-6 max-w-4xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-stone-900">Product Frequently Asked Questions</h4>
                        <p className="text-xs text-stone-500 mt-1">
                          Address customer questions on cold grinding, installation, cleaning, and grain compatibility.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addFaq}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-black transition"
                      >
                        <Plus size={14} />
                        Add Question
                      </button>
                    </div>

                    <div className="space-y-4">
                      {config.faqs.map((faq, idx) => (
                        <div
                          key={faq.id}
                          className="p-4 rounded-2xl border border-stone-200 bg-[#FAF7F2] space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-red-800">Q{idx + 1}</span>
                            <button
                              type="button"
                              onClick={() => deleteFaq(idx)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={faq.question}
                            onChange={(e) => updateFaq(idx, { question: e.target.value })}
                            className="w-full font-bold text-xs bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-stone-900"
                            placeholder="Customer Question"
                          />
                          <textarea
                            rows={2}
                            value={faq.answer}
                            onChange={(e) => updateFaq(idx, { answer: e.target.value })}
                            className="w-full text-xs bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-stone-700"
                            placeholder="Helpful, detailed answer..."
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 8: EXTERNAL SHOPPING & CONTACT */}
                {activeTab === "external" && (
                  <div className="space-y-6">
                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
                            WHATSAPP CONTACT
                          </h4>
                          <p className="text-[11px] text-stone-500">
                            Configure the Ask on WhatsApp button for this product.
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={config.externalContact?.whatsappEnabled !== false}
                          onChange={(e) =>
                            setConfig((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    externalContact: {
                                      whatsappEnabled: e.target.checked,
                                      whatsappNumber: prev.externalContact?.whatsappNumber ?? "919316460477",
                                      whatsappMessage: prev.externalContact?.whatsappMessage ?? "",
                                      amazonEnabled: prev.externalContact?.amazonEnabled ?? false,
                                      amazonUrl: prev.externalContact?.amazonUrl ?? "",
                                    },
                                  }
                                : prev
                            )
                          }
                          className="h-4 w-4 accent-red-700"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase text-stone-700 mb-1">
                          WhatsApp Number (with country code, e.g. +919316460477)
                        </label>
                        <input
                          type="text"
                          value={config.externalContact?.whatsappNumber ?? "919316460477"}
                          onChange={(e) =>
                            setConfig((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    externalContact: {
                                      whatsappEnabled: prev.externalContact?.whatsappEnabled !== false,
                                      whatsappNumber: e.target.value,
                                      whatsappMessage: prev.externalContact?.whatsappMessage ?? "",
                                      amazonEnabled: prev.externalContact?.amazonEnabled ?? false,
                                      amazonUrl: prev.externalContact?.amazonUrl ?? "",
                                    },
                                  }
                                : prev
                            )
                          }
                          className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase text-stone-700 mb-1">
                          Pre-filled Message (Optional)
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Leave empty to use the default product inquiry message."
                          value={config.externalContact?.whatsappMessage ?? ""}
                          onChange={(e) =>
                            setConfig((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    externalContact: {
                                      whatsappEnabled: prev.externalContact?.whatsappEnabled !== false,
                                      whatsappNumber: prev.externalContact?.whatsappNumber ?? "919316460477",
                                      whatsappMessage: e.target.value,
                                      amazonEnabled: prev.externalContact?.amazonEnabled ?? false,
                                      amazonUrl: prev.externalContact?.amazonUrl ?? "",
                                    },
                                  }
                                : prev
                            )
                          }
                          className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
                            AMAZON AVAILABILITY
                          </h4>
                          <p className="text-[11px] text-stone-500">
                            Show Available at Amazon only when enabled with a valid HTTPS Amazon URL.
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={Boolean(config.externalContact?.amazonEnabled)}
                          onChange={(e) =>
                            setConfig((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    externalContact: {
                                      whatsappEnabled: prev.externalContact?.whatsappEnabled !== false,
                                      whatsappNumber: prev.externalContact?.whatsappNumber ?? "919316460477",
                                      whatsappMessage: prev.externalContact?.whatsappMessage ?? "",
                                      amazonEnabled: e.target.checked,
                                      amazonUrl: prev.externalContact?.amazonUrl ?? "",
                                    },
                                  }
                                : prev
                            )
                          }
                          className="h-4 w-4 accent-red-700"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase text-stone-700 mb-1">
                          Amazon Product URL
                        </label>
                        <input
                          type="url"
                          placeholder="https://www.amazon.in/dp/..."
                          value={config.externalContact?.amazonUrl ?? ""}
                          onChange={(e) =>
                            setConfig((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    externalContact: {
                                      whatsappEnabled: prev.externalContact?.whatsappEnabled !== false,
                                      whatsappNumber: prev.externalContact?.whatsappNumber ?? "919316460477",
                                      whatsappMessage: prev.externalContact?.whatsappMessage ?? "",
                                      amazonEnabled: prev.externalContact?.amazonEnabled ?? false,
                                      amazonUrl: e.target.value,
                                    },
                                  }
                                : prev
                            )
                          }
                          className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 9: PRODUCT OPTIONS (BLADE CONFIGURATION) */}
                {activeTab === "options" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
                          BLADE CONFIGURATION
                        </h4>
                        <p className="text-[11px] text-stone-600">
                          Allow customers to choose the blade configuration for this product.
                        </p>
                        <p className="mt-0.5 text-[10px] text-stone-500">
                          When enabled, customers can select their preferred blade configuration on the product page.
                        </p>
                      </div>
                      <label className="flex items-center gap-2 text-xs font-bold text-stone-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(config.bladeConfig?.enabled)}
                          onChange={(e) =>
                            setConfig((prev) => {
                              if (!prev) return prev;
                              const existingOpts = prev.bladeConfig?.options?.length
                                ? prev.bladeConfig.options
                                : [
                                    { id: "blade-4", name: "4 Blade", bladeCount: 4, description: "Standard blade configuration", priceAdjustment: 0, isDefault: true, isEnabled: true },
                                    { id: "blade-6", name: "6 Blade", bladeCount: 6, description: "Six-blade configuration", priceAdjustment: 0, isDefault: false, isEnabled: true },
                                  ];
                              return {
                                ...prev,
                                bladeConfig: { enabled: e.target.checked, options: existingOpts },
                              };
                            })
                          }
                          className="h-4 w-4 accent-red-700"
                        />
                        <span>Enable Blade Selection</span>
                      </label>
                    </div>

                    {config.bladeConfig?.enabled && (() => {
                      const opts = config.bladeConfig.options || [];
                      const defaultOpt = opts.find((o) => o.isDefault && o.isEnabled !== false) || opts[0];
                      const basePrice = Number(product.price) || 0;
                      const adjPrice = Number(defaultOpt?.priceAdjustment) || 0;
                      const finalPrice = basePrice + adjPrice;

                      return (
                        <div className="space-y-4">
                          {/* Live Price Preview */}
                          <div className="rounded-xl border border-stone-200 bg-white p-3.5 text-xs space-y-1">
                            <div className="font-bold uppercase tracking-wider text-[10px] text-red-700">
                              Live Price Preview ({defaultOpt?.name || "Default"})
                            </div>
                            <div className="flex flex-wrap gap-4 text-stone-700">
                              <span>Base Product Price: <strong>₹{basePrice.toLocaleString("en-IN")}</strong></span>
                              <span>Additional Price: <strong>₹{adjPrice.toLocaleString("en-IN")}</strong></span>
                              <span>Final Customer Price: <strong className="text-stone-900">₹{finalPrice.toLocaleString("en-IN")}</strong></span>
                            </div>
                          </div>

                          <div className="space-y-3">
                            {opts.map((opt, idx) => (
                              <div key={opt.id} className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase text-stone-700 mb-1">
                                      Option Name
                                    </label>
                                    <input
                                      type="text"
                                      value={opt.name}
                                      placeholder="e.g. 4 Blade"
                                      onChange={(e) => {
                                        const next = [...opts];
                                        next[idx] = { ...opt, name: e.target.value };
                                        setConfig((prev) => (prev ? { ...prev, bladeConfig: { enabled: true, options: next } } : prev));
                                      }}
                                      className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-bold"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase text-stone-700 mb-1">
                                      Number of Blades
                                    </label>
                                    <input
                                      type="number"
                                      min={1}
                                      value={opt.bladeCount}
                                      onChange={(e) => {
                                        const next = [...opts];
                                        next[idx] = { ...opt, bladeCount: Math.max(1, Math.floor(Number(e.target.value) || 1)) };
                                        setConfig((prev) => (prev ? { ...prev, bladeConfig: { enabled: true, options: next } } : prev));
                                      }}
                                      className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase text-stone-700 mb-1">
                                      Additional Price (₹)
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      value={opt.priceAdjustment}
                                      onChange={(e) => {
                                        const next = [...opts];
                                        next[idx] = { ...opt, priceAdjustment: Math.max(0, Number(e.target.value) || 0) };
                                        setConfig((prev) => (prev ? { ...prev, bladeConfig: { enabled: true, options: next } } : prev));
                                      }}
                                      className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-bold"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase text-stone-700 mb-1">
                                      Short Description
                                    </label>
                                    <input
                                      type="text"
                                      value={opt.description || ""}
                                      placeholder="Standard blade configuration"
                                      onChange={(e) => {
                                        const next = [...opts];
                                        next[idx] = { ...opt, description: e.target.value };
                                        setConfig((prev) => (prev ? { ...prev, bladeConfig: { enabled: true, options: next } } : prev));
                                      }}
                                      className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                                    />
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 text-xs">
                                  <div className="flex flex-wrap items-center gap-4">
                                    <label className="flex items-center gap-1.5 font-semibold text-stone-700 cursor-pointer">
                                      <input
                                        type="radio"
                                        name="default-blade-option"
                                        checked={Boolean(opt.isDefault)}
                                        onChange={() => {
                                          const next = opts.map((o, i) => ({ ...o, isDefault: i === idx }));
                                          setConfig((prev) => (prev ? { ...prev, bladeConfig: { enabled: true, options: next } } : prev));
                                        }}
                                        className="accent-red-700"
                                      />
                                      <span>Make This the Default Option</span>
                                    </label>

                                    <label className="flex items-center gap-1.5 font-semibold text-stone-700 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={opt.isEnabled !== false}
                                        onChange={(e) => {
                                          const next = [...opts];
                                          next[idx] = { ...opt, isEnabled: e.target.checked };
                                          setConfig((prev) => (prev ? { ...prev, bladeConfig: { enabled: true, options: next } } : prev));
                                        }}
                                        className="accent-red-700"
                                      />
                                      <span>Show This Option to Customers</span>
                                    </label>
                                  </div>

                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() => {
                                        const next = [...opts];
                                        const [moved] = next.splice(idx, 1);
                                        next.splice(idx - 1, 0, moved);
                                        setConfig((prev) => (prev ? { ...prev, bladeConfig: { enabled: true, options: next } } : prev));
                                      }}
                                      className="rounded border border-stone-200 px-2 py-1 text-[10px] font-bold disabled:opacity-30"
                                    >
                                      Up
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === opts.length - 1}
                                      onClick={() => {
                                        const next = [...opts];
                                        const [moved] = next.splice(idx, 1);
                                        next.splice(idx + 1, 0, moved);
                                        setConfig((prev) => (prev ? { ...prev, bladeConfig: { enabled: true, options: next } } : prev));
                                      }}
                                      className="rounded border border-stone-200 px-2 py-1 text-[10px] font-bold disabled:opacity-30"
                                    >
                                      Down
                                    </button>
                                    {opts.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const next = opts.filter((_, i) => i !== idx);
                                          setConfig((prev) => (prev ? { ...prev, bladeConfig: { enabled: true, options: next } } : prev));
                                        }}
                                        className="rounded border border-red-200 px-2 py-1 text-[10px] font-bold text-red-600"
                                      >
                                        Delete
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const next = [
                                ...opts,
                                {
                                  id: `blade-${Date.now()}`,
                                  name: "New Blade Option",
                                  bladeCount: 6,
                                  description: "",
                                  priceAdjustment: 0,
                                  isDefault: false,
                                  isEnabled: true,
                                },
                              ];
                              setConfig((prev) => (prev ? { ...prev, bladeConfig: { enabled: true, options: next } } : prev));
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:border-red-700"
                          >
                            <Plus size={13} /> Add Blade Option
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* TAB 8: STOREFRONT PREVIEW */}
                {activeTab === "preview" && (
                  <div className="space-y-4">
                    {/* Device Switcher */}
                    <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                          Storefront Responsive Preview
                        </h4>
                        <p className="text-[11px] text-stone-400">
                          Live simulated render of configured highlights, capabilities, accessories, and specs.
                        </p>
                      </div>

                      <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 border border-stone-200">
                        <button
                          type="button"
                          onClick={() => setPreviewDevice("desktop")}
                          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition ${
                            previewDevice === "desktop" ? "bg-white text-stone-900 shadow-xs" : "text-stone-500"
                          }`}
                        >
                          <Monitor size={14} /> Desktop (1440px)
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewDevice("tablet")}
                          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition ${
                            previewDevice === "tablet" ? "bg-white text-stone-900 shadow-xs" : "text-stone-500"
                          }`}
                        >
                          <Tablet size={14} /> Tablet (768px)
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewDevice("mobile")}
                          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition ${
                            previewDevice === "mobile" ? "bg-white text-stone-900 shadow-xs" : "text-stone-500"
                          }`}
                        >
                          <Smartphone size={14} /> Mobile (390px)
                        </button>
                      </div>
                    </div>

                    {/* Preview Stage */}
                    <div className="flex justify-center bg-stone-100 p-6 rounded-2xl overflow-x-auto min-h-[500px]">
                      <div
                        className={`bg-[#FAF7F2] rounded-3xl shadow-lg border border-stone-200 p-6 transition-all duration-300 space-y-8 ${
                          previewDevice === "desktop"
                            ? "w-full max-w-4xl"
                            : previewDevice === "tablet"
                            ? "w-[768px]"
                            : "w-[390px]"
                        }`}
                      >
                        {/* Simulated Buy Box */}
                        <div className="border-b border-stone-200 pb-6">
                          <p className="text-xs font-bold text-red-700 uppercase tracking-widest">
                            {config.badgeText ?? "COMPACT RANGE"}
                          </p>
                          <h1 className="text-2xl font-bold text-stone-900 mt-1">{product.name}</h1>
                          <p className="text-xs text-stone-500 mt-1">{product.short_description}</p>
                          <div className="mt-3 flex items-baseline gap-2">
                            <span className="text-2xl font-bold text-stone-900">
                              ₹{product.price.toLocaleString("en-IN")}
                            </span>
                            {product.compare_at_price && (
                              <span className="text-sm text-stone-400 line-through">
                                ₹{Number(product.compare_at_price).toLocaleString("en-IN")}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Simulated Highlights */}
                        {config.sections.highlights.isEnabled && (
                          <div className="space-y-3">
                            <h3 className="text-sm font-bold text-stone-900">
                              {config.sections.highlights.title}
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {config.highlights.map((hl) => (
                                <div key={hl.id} className="p-3 bg-white rounded-xl border border-stone-200">
                                  <span className="text-[10px] font-bold text-red-700 uppercase">{hl.tag}</span>
                                  <h4 className="text-xs font-bold text-stone-900 mt-0.5">{hl.title}</h4>
                                  <p className="text-[11px] text-stone-500 mt-1">{hl.description}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Simulated Capabilities */}
                        {config.sections.capabilities.isEnabled && (
                          <div className="space-y-3">
                            <h3 className="text-sm font-bold text-stone-900">
                              {config.sections.capabilities.title}
                            </h3>
                            <div className="grid grid-cols-2 gap-2">
                              {config.capabilities.map((cap) => (
                                <div key={cap.id} className="p-2.5 bg-white rounded-lg border border-stone-200">
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-stone-100 text-stone-600">
                                    {cap.category}
                                  </span>
                                  <p className="text-xs font-bold text-stone-900 mt-1">{cap.name}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Simulated Accessories */}
                        {config.sections.accessories.isEnabled && (
                          <div className="space-y-3">
                            <h3 className="text-sm font-bold text-stone-900">
                              {config.sections.accessories.title}
                            </h3>
                            <div className="space-y-2">
                              {config.accessories.map((acc) => (
                                <div key={acc.id} className="p-2.5 bg-white rounded-lg border border-stone-200 flex justify-between items-center text-xs">
                                  <span className="font-semibold text-stone-900">{acc.title}</span>
                                  <span className="text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-full">
                                    {acc.quantityBadge}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
