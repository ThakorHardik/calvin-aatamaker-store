"use client";

import { ImageFieldWithUpload } from "@/components/admin/hero-studio-utils";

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
  | "highlights"
  | "capabilities"
  | "accessories"
  | "specifications"
  | "confidence"
  | "faqs"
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
              { id: "highlights", label: "Engineering Cards", icon: Sparkles },
              { id: "capabilities", label: "Milling Capabilities", icon: Wheat },
              { id: "accessories", label: "Included in Box", icon: Package },
              { id: "specifications", label: "Technical Specs", icon: Grid },
              { id: "confidence", label: "Trust & Warranty", icon: ShieldCheck },
              { id: "faqs", label: "Product FAQs", icon: Info },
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
                      {Object.entries(config.sections).map(([key, sec]) => (
                        <div
                          key={key}
                          className="flex items-center justify-between p-4 rounded-2xl border border-stone-200 bg-[#FAF7F2] hover:border-stone-300 transition"
                        >
                          <div className="flex items-center gap-4">
                            <span className="flex items-center justify-center h-7 w-7 rounded-lg bg-stone-200/70 text-xs font-bold text-stone-700">
                              {sec.sortOrder}
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-stone-900">{sec.title}</span>
                                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-stone-200 text-stone-600">
                                  #{key}
                                </span>
                              </div>
                              <p className="text-xs text-stone-500 mt-0.5">{sec.subtitle}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-stone-700">
                              <input
                                type="checkbox"
                                checked={sec.isEnabled}
                                onChange={(e) =>
                                  updateSection(key as keyof ProductStudioConfig["sections"], {
                                    isEnabled: e.target.checked,
                                  })
                                }
                                className="h-4 w-4 rounded border-stone-300 text-red-700 focus:ring-red-600"
                              />
                              {sec.isEnabled ? "Visible" : "Hidden"}
                            </label>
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
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-stone-900">Technical Specifications Sheet</h4>
                        <p className="text-xs text-stone-500 mt-1">
                          Physical dimensions ({product.dimensions_cm?.height ?? 88}×{product.dimensions_cm?.width ?? 48}×{product.dimensions_cm?.depth ?? 34} cm), electrical ratings, and milling capacity.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addSpec}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-black transition"
                      >
                        <Plus size={14} />
                        Add Spec Field
                      </button>
                    </div>

                    <div className="space-y-2">
                      {config.customSpecs.map((spec, idx) => (
                        <div
                          key={spec.id}
                          className="flex items-center gap-3 p-3 rounded-xl border border-stone-200 bg-[#FAF7F2]"
                        >
                          <input
                            type="text"
                            value={spec.label}
                            onChange={(e) => updateSpec(idx, { label: e.target.value })}
                            className="w-1/3 text-xs font-bold bg-white border border-stone-200 rounded px-2.5 py-1 text-stone-900"
                            placeholder="Specification Label"
                          />
                          <input
                            type="text"
                            value={spec.value}
                            onChange={(e) => updateSpec(idx, { value: e.target.value })}
                            className="flex-1 text-xs bg-white border border-stone-200 rounded px-2.5 py-1 text-stone-800"
                            placeholder="Verified Value"
                          />
                          <input
                            type="text"
                            value={spec.unit ?? ""}
                            onChange={(e) => updateSpec(idx, { unit: e.target.value })}
                            className="w-16 text-xs bg-white border border-stone-200 rounded px-2 py-1 text-stone-600 text-center"
                            placeholder="Unit"
                          />
                          <button
                            type="button"
                            onClick={() => deleteSpec(idx)}
                            className="p-1 text-red-500 hover:text-red-700"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 6: CONFIDENCE & WARRANTY */}
                {activeTab === "confidence" && (
                  <div className="space-y-6 max-w-4xl">
                    <div>
                      <h4 className="text-sm font-bold text-stone-900">Warranty, Shipping &amp; Trust Assurances</h4>
                      <p className="text-xs text-stone-500 mt-1">
                        Configure verified manufacturer warranty coverage, safe delivery terms, and customer assurances.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">
                          Official Warranty Notice
                        </label>
                        <input
                          type="text"
                          value={config.warrantyNotice}
                          onChange={(e) => setConfig({ ...config, warrantyNotice: e.target.value })}
                          className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs text-stone-900 focus:border-red-600 focus:outline-hidden"
                          placeholder="e.g. 1 Year Official Comprehensive Domestic Warranty across India."
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">
                          Freight &amp; Delivery Notice
                        </label>
                        <input
                          type="text"
                          value={config.shippingNotice}
                          onChange={(e) => setConfig({ ...config, shippingNotice: e.target.value })}
                          className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs text-stone-900 focus:border-red-600 focus:outline-hidden"
                          placeholder="e.g. Free doorstep delivery across India. Carefully packed in reinforced multi-layer carton."
                        />
                      </div>
                    </div>
                  </div>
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
