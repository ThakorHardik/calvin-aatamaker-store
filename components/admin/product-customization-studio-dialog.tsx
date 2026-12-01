"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Box,
  CheckCircle2,
  Eye,
  LoaderCircle,
  Palette,
  Plus,
  Save,
  ShieldCheck,
  Sliders,
  Trash2,
  X,
} from "lucide-react";
import type {
  ProductCustomizationConfig,
  CustomizationField,
  CustomizationOption,
} from "@/types/customization";
import type { Product3DModel, ProductPrintableSurface } from "@/types/3d-model";

interface ProductCustomizationStudioDialogProps {
  isOpen: boolean;
  onClose: () => void;
  product: {
    id: string;
    name: string;
    slug: string;
    sku?: string | null;
    price: number | string;
    is_customisable?: boolean;
    customization_config?: ProductCustomizationConfig | null;
  } | null;
  models?: Product3DModel[];
  surfaces?: ProductPrintableSurface[];
  onConfigSaved?: (updatedProduct: unknown) => void;
  onSaved?: () => void;
}

export function ProductCustomizationStudioDialog({
  isOpen,
  onClose,
  product,
  models: propModels,
  surfaces: propSurfaces,
  onConfigSaved,
  onSaved,
}: ProductCustomizationStudioDialogProps) {
  const [activeTab, setActiveTab] = useState<"options" | "model" | "rules" | "preview">("options");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Draft Configuration State
  const [enabled, setEnabled] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [selectedSurfaceId, setSelectedSurfaceId] = useState<string>("");
  const [basePrice, setBasePrice] = useState<number>(0);
  const [allowPhotoUpload, setAllowPhotoUpload] = useState(true);
  const [allowTextTools, setAllowTextTools] = useState(true);
  const [fields, setFields] = useState<CustomizationField[]>([]);

  // Preview interactive state
  const [previewValues, setPreviewValues] = useState<Record<string, string>>({});

  // Model assignment warning
  const [showModelReplacementWarning, setShowModelReplacementWarning] = useState(false);
  const [pendingModelId, setPendingModelId] = useState<string | null>(null);

  // Draft vs Published State Management
  const [hasDraft, setHasDraft] = useState(false);
  const [activeDraftVersion, setActiveDraftVersion] = useState<"draft" | "published">("published");

  // Initialize from product config (prioritizing existing saved draft if present)
  useEffect(() => {
    if (!product) return;
    const cfg = product.customization_config;
    const draft = cfg?.draft_config;

    const hasSavedDraft = Boolean(draft && typeof draft === "object" && Object.keys(draft).length > 0);
    setHasDraft(hasSavedDraft);

    // Default to displaying draft if present, otherwise live published config
    const source = hasSavedDraft ? draft : cfg;
    setActiveDraftVersion(hasSavedDraft ? "draft" : "published");

    setEnabled(product.is_customisable ?? source?.enabled ?? false);
    setSelectedModelId(source?.model_id || "");
    setSelectedSurfaceId(source?.surface_id || "");
    setBasePrice(source?.base_customization_price || 0);
    setAllowPhotoUpload(source?.allow_photo_upload ?? true);
    setAllowTextTools(source?.allow_text_tools ?? true);
    setFields(Array.isArray(source?.fields) ? JSON.parse(JSON.stringify(source.fields)) : []);
    setError(null);
    setSuccessMsg(null);
  }, [product]);

  // Load published configuration vs draft
  const loadVersion = (version: "draft" | "published") => {
    if (!product?.customization_config) return;
    const source = version === "draft" && product.customization_config.draft_config
      ? product.customization_config.draft_config
      : product.customization_config;

    setActiveDraftVersion(version);
    setEnabled(source.enabled ?? false);
    setSelectedModelId(source.model_id || "");
    setSelectedSurfaceId(source.surface_id || "");
    setBasePrice(source.base_customization_price || 0);
    setAllowPhotoUpload(source.allow_photo_upload ?? true);
    setAllowTextTools(source.allow_text_tools ?? true);
    setFields(Array.isArray(source.fields) ? JSON.parse(JSON.stringify(source.fields)) : []);
    setSuccessMsg(`Switched view to ${version === "draft" ? "Staged Draft" : "Live Published"} configuration.`);
    setTimeout(() => setSuccessMsg(null), 2500);
  };

  // Models and surfaces state with automatic fetch fallback
  const [internalModels, setInternalModels] = useState<Product3DModel[]>(propModels || []);
  const [internalSurfaces, setInternalSurfaces] = useState<ProductPrintableSurface[]>(propSurfaces || []);

  useEffect(() => {
    if (propModels && propModels.length > 0) setInternalModels(propModels);
    if (propSurfaces && propSurfaces.length > 0) setInternalSurfaces(propSurfaces);
  }, [propModels, propSurfaces]);

  useEffect(() => {
    if (!isOpen) return;
    if ((!propModels || propModels.length === 0) || (!propSurfaces || propSurfaces.length === 0)) {
      fetch("/api/admin/customization-studio")
        .then((res) => res.json())
        .then((data) => {
          if (data?.models) setInternalModels(data.models);
          if (data?.surfaces) setInternalSurfaces(data.surfaces);
        })
        .catch(() => {});
    }
  }, [isOpen, propModels, propSurfaces]);

  const models = propModels && propModels.length > 0 ? propModels : internalModels;
  const surfaces = propSurfaces && propSurfaces.length > 0 ? propSurfaces : internalSurfaces;

  // Available surfaces for currently selected model
  const availableSurfaces = surfaces.filter((s) => s.model_id === selectedModelId);

  // Ensure surface is set if available
  useEffect(() => {
    if (selectedModelId && availableSurfaces.length > 0 && !selectedSurfaceId) {
      setSelectedSurfaceId(availableSurfaces[0].id);
    }
  }, [selectedModelId, availableSurfaces, selectedSurfaceId]);

  if (!isOpen || !product) return null;

  // Option / Field Handlers
  const handleAddField = (type: "select" | "swatch" | "text") => {
    const newField: CustomizationField = {
      id: `field_${Date.now()}`,
      type,
      label: type === "swatch" ? "Cabinet Finish Accent" : type === "select" ? "Included Add-on Kit" : "Custom Laser Inscription",
      required: true,
      help_text: "",
      options:
        type === "select" || type === "swatch"
          ? [
              {
                id: `opt_${Date.now()}_1`,
                value: "standard",
                label: "Standard Factory Finish",
                price_delta: 0,
                swatch_color: "#1c1917",
              },
            ]
          : undefined,
    };
    setFields([...fields, newField]);
  };

  const handleRemoveField = (fieldIndex: number) => {
    setFields(fields.filter((_, idx) => idx !== fieldIndex));
  };

  const handleUpdateField = (fieldIndex: number, partial: Partial<CustomizationField>) => {
    setFields(
      fields.map((f, idx) => (idx === fieldIndex ? { ...f, ...partial } : f))
    );
  };

  const handleAddOption = (fieldIndex: number) => {
    const field = fields[fieldIndex];
    if (!field) return;
    const currentOptions = field.options || [];
    const newOption: CustomizationOption = {
      id: `opt_${Date.now()}`,
      value: `option_${currentOptions.length + 1}`,
      label: `New Option Choice`,
      price_delta: 500,
      swatch_color: "#b45309",
    };
    handleUpdateField(fieldIndex, { options: [...currentOptions, newOption] });
  };

  const handleRemoveOption = (fieldIndex: number, optIndex: number) => {
    const field = fields[fieldIndex];
    if (!field?.options) return;
    handleUpdateField(fieldIndex, {
      options: field.options.filter((_, idx) => idx !== optIndex),
    });
  };

  const handleUpdateOption = (
    fieldIndex: number,
    optIndex: number,
    partial: Partial<CustomizationOption>
  ) => {
    const field = fields[fieldIndex];
    if (!field?.options) return;
    const nextOptions = field.options.map((opt, idx) =>
      idx === optIndex ? { ...opt, ...partial } : opt
    );
    handleUpdateField(fieldIndex, { options: nextOptions });
  };

  // Model Selection with Replacement Safety
  const handleSelectModel = (newModelId: string) => {
    if (selectedModelId && selectedModelId !== newModelId) {
      setPendingModelId(newModelId);
      setShowModelReplacementWarning(true);
    } else {
      setSelectedModelId(newModelId);
      const matchSurfaces = surfaces.filter((s) => s.model_id === newModelId);
      setSelectedSurfaceId(matchSurfaces[0]?.id || "");
    }
  };

  const confirmModelReplacement = () => {
    if (pendingModelId) {
      setSelectedModelId(pendingModelId);
      const matchSurfaces = surfaces.filter((s) => s.model_id === pendingModelId);
      setSelectedSurfaceId(matchSurfaces[0]?.id || "");
    }
    setShowModelReplacementWarning(false);
    setPendingModelId(null);
  };

  // Save Draft vs Publish Configuration
  const handleSaveAction = async (action: "save_draft" | "publish" | "discard_draft") => {
    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    // Validation (stricter for publish, permissive for draft)
    if (action === "publish" || action === "save_draft") {
      for (const f of fields) {
        if (!f.label.trim()) {
          setError(`Field label cannot be blank.`);
          setSaving(false);
          return;
        }
        if (f.type === "select" || f.type === "swatch") {
          if (action === "publish" && (!f.options || f.options.length === 0)) {
            setError(`Field "${f.label}" must contain at least one option to publish.`);
            setSaving(false);
            return;
          }
          for (const opt of f.options || []) {
            if (!opt.value.trim() || !opt.label.trim()) {
              setError(`Option label and internal value in "${f.label}" cannot be blank.`);
              setSaving(false);
              return;
            }
            if (typeof opt.price_delta !== "number" || opt.price_delta < 0) {
              setError(`Price difference for "${opt.label}" must be 0 or a positive number.`);
              setSaving(false);
              return;
            }
          }
        }
      }
    }

    const compiledConfig: ProductCustomizationConfig = {
      enabled,
      model_id: selectedModelId || null,
      surface_id: selectedSurfaceId || null,
      base_customization_price: basePrice,
      allow_photo_upload: allowPhotoUpload,
      allow_text_tools: allowTextTools,
      mode: "demonstration",
      fields,
    };

    try {
      const res = await fetch("/api/admin/customization-studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          customizationConfig: compiledConfig,
          isCustomisable: enabled,
          action,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || `Failed to ${action.replace("_", " ")}.`);
        return;
      }

      if (action === "save_draft") {
        setHasDraft(true);
        setActiveDraftVersion("draft");
        setSuccessMsg(`✓ Staged draft saved for ${product.name}! Live customer store remains unchanged.`);
      } else if (action === "publish") {
        setHasDraft(false);
        setActiveDraftVersion("published");
        setSuccessMsg(`✓ Customization configuration published live for ${product.name}!`);
      } else if (action === "discard_draft") {
        setHasDraft(false);
        setActiveDraftVersion("published");
        setSuccessMsg(`✓ Draft discarded. Restored live configuration.`);
        if (product.customization_config) {
          const live = product.customization_config;
          setEnabled(product.is_customisable ?? live.enabled ?? false);
          setSelectedModelId(live.model_id || "");
          setSelectedSurfaceId(live.surface_id || "");
          setBasePrice(live.base_customization_price || 0);
          setAllowPhotoUpload(live.allow_photo_upload ?? true);
          setAllowTextTools(live.allow_text_tools ?? true);
          setFields(Array.isArray(live.fields) ? JSON.parse(JSON.stringify(live.fields)) : []);
        }
      }

      if (onConfigSaved) onConfigSaved(json.product);
      if (onSaved) onSaved();
      setTimeout(() => {
        setSuccessMsg(null);
      }, 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Network error";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  // Preview Price Delta calculation
  let calculatedPreviewDelta = basePrice;
  for (const f of fields) {
    const val = previewValues[f.id];
    if (f.options && val) {
      const opt = f.options.find((o) => o.value === val);
      if (opt) calculatedPreviewDelta += opt.price_delta;
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-3 sm:p-6 backdrop-blur-xs animate-fade-in">
      <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col rounded-3xl bg-[#FDFBF7] shadow-2xl border border-stone-300/80 overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200/80 bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 shadow-2xs">
              <Sliders size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-stone-900">Customization Studio</h2>
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                  {product.name}
                </span>
                {enabled ? (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 flex items-center gap-1">
                    <CheckCircle2 size={11} /> Enabled
                  </span>
                ) : (
                  <span className="rounded-full bg-stone-200 px-2.5 py-0.5 text-[10px] font-semibold text-stone-600">
                    Disabled
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-500 mt-0.5">
                Manage 3D machine connections, printable door panel surfaces, cabinet finishes &amp; add-on kit options.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasDraft && (
              <div className="hidden sm:flex items-center rounded-xl bg-stone-100 p-1 border border-stone-200 text-xs">
                <button
                  type="button"
                  onClick={() => loadVersion("draft")}
                  className={`rounded-lg px-2.5 py-1 font-bold transition ${
                    activeDraftVersion === "draft"
                      ? "bg-amber-500 text-white shadow-2xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  Staged Draft
                </button>
                <button
                  type="button"
                  onClick={() => loadVersion("published")}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    activeDraftVersion === "published"
                      ? "bg-white text-stone-900 shadow-2xs font-bold"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  Live Published
                </button>
              </div>
            )}

            {hasDraft && (
              <button
                type="button"
                onClick={() => handleSaveAction("discard_draft")}
                disabled={saving}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition shadow-2xs disabled:opacity-50"
                title="Discard staged draft and revert to live configuration"
              >
                Discard Draft
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSaveAction("save_draft")}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 transition shadow-2xs disabled:opacity-50"
              title="Save draft without updating live customer customizer"
            >
              <Save size={13} className="text-amber-700" />
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveAction("publish")}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800 transition shadow-xs disabled:opacity-50"
              title="Validate and publish configuration to live customer storefront"
            >
              {saving ? <LoaderCircle size={14} className="animate-spin text-amber-400" /> : <CheckCircle2 size={14} className="text-emerald-400" />}
              <span>Publish Configuration</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-500 hover:bg-stone-100 transition"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Notifications */}
        {error && (
          <div className="bg-red-50 border-b border-red-200 px-6 py-2.5 text-xs text-red-700 font-medium flex items-center gap-2">
            <AlertCircle size={15} className="text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2.5 text-xs text-emerald-800 font-bold flex items-center gap-2">
            <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center border-b border-stone-200 bg-stone-100/60 px-6 pt-2 gap-1 overflow-x-auto">
          {[
            { id: "options", label: "Finishes & Add-On Kits", icon: Sliders },
            { id: "model", label: "3D Model & Printable Surface", icon: Box },
            { id: "rules", label: "Studio Rules & Tools", icon: ShieldCheck },
            { id: "preview", label: "Live Customer Preview", icon: Eye },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold transition whitespace-nowrap ${
                  isActive
                    ? "border-amber-600 bg-white text-stone-900 rounded-t-xl shadow-2xs"
                    : "border-transparent text-stone-500 hover:text-stone-800"
                }`}
              >
                <Icon size={14} className={isActive ? "text-amber-600" : "text-stone-400"} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* TAB 1: FINISHES & OPTIONS */}
          {activeTab === "options" && (
            <div className="space-y-6">
              {/* Studio Master Toggle */}
              <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Enable Customization Studio for this Product</h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    When enabled, the &ldquo;Personalise This Machine&rdquo; button appears on the storefront product overview.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
              </div>

              {/* Base Surcharge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
                  <label className="text-xs font-bold text-stone-700 block mb-1">
                    Base Personalization Surcharge (₹)
                  </label>
                  <p className="text-[11px] text-stone-500 mb-2">
                    Default flat cost added for any custom order (leave 0 if customization price is derived solely from options).
                  </p>
                  <input
                    type="number"
                    min="0"
                    value={basePrice}
                    onChange={(e) => setBasePrice(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-900 focus:border-amber-600 focus:outline-hidden"
                  />
                </div>

                <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs flex flex-col justify-center">
                  <span className="text-xs font-bold text-stone-700 block mb-1">Total Configured Options</span>
                  <div className="text-lg font-display font-bold text-amber-700">
                    {fields.length} Customization Field(s)
                  </div>
                  <span className="text-[11px] text-stone-500">
                    {fields.reduce((acc, f) => acc + (f.options?.length || 0), 0)} selectable choices configured
                  </span>
                </div>
              </div>

              {/* Configured Fields List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-600">
                    Configured Customization Options
                  </h4>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddField("swatch")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 shadow-2xs"
                    >
                      <Plus size={13} className="text-amber-700" />
                      <span>Add Cabinet Finish (Swatch)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddField("select")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 shadow-2xs"
                    >
                      <Plus size={13} className="text-amber-700" />
                      <span>Add Kit Choice (Select)</span>
                    </button>
                  </div>
                </div>

                {fields.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-stone-300 bg-white p-8 text-center text-stone-400">
                    <Palette size={32} className="mx-auto mb-2 text-stone-300" />
                    <p className="text-xs font-semibold text-stone-600">No customization options configured yet.</p>
                    <p className="text-[11px] text-stone-400 mt-1">
                      Click the buttons above to add cabinet finishes (teak, walnut, brass) or included accessory kits.
                    </p>
                  </div>
                ) : (
                  fields.map((field, fIdx) => (
                    <div
                      key={field.id}
                      className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs space-y-4"
                    >
                      <div className="flex items-start justify-between gap-4 border-b border-stone-100 pb-3">
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="text-[10px] font-bold text-stone-500 uppercase">Field Label</label>
                            <input
                              type="text"
                              value={field.label}
                              onChange={(e) => handleUpdateField(fIdx, { label: e.target.value })}
                              placeholder="e.g. Cabinet Finish"
                              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-bold text-stone-900"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-stone-500 uppercase">Field Type</label>
                            <select
                              value={field.type}
                              onChange={(e) =>
                                handleUpdateField(fIdx, {
                                  type: e.target.value as CustomizationField["type"],
                                })
                              }
                              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-900"
                            >
                              <option value="swatch">Swatch (Finishes / Colors)</option>
                              <option value="select">Select Menu (Accessory Kits)</option>
                              <option value="text">Text Inscription</option>
                            </select>
                          </div>

                          <div className="flex items-center gap-3 pt-5">
                            <label className="flex items-center gap-1.5 text-xs font-medium text-stone-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={field.required}
                                onChange={(e) => handleUpdateField(fIdx, { required: e.target.checked })}
                                className="rounded text-amber-600"
                              />
                              <span>Required Selection</span>
                            </label>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveField(fIdx)}
                          className="text-stone-400 hover:text-red-600 p-1 transition"
                          title="Remove field"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      {/* Options List */}
                      {(field.type === "select" || field.type === "swatch") && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-stone-600">
                              Selectable Choices ({field.options?.length || 0})
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAddOption(fIdx)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:text-amber-800"
                            >
                              <Plus size={12} /> Add Choice
                            </button>
                          </div>

                          <div className="divide-y divide-stone-100 border border-stone-100 rounded-xl overflow-hidden bg-stone-50/50">
                            {field.options?.map((opt, oIdx) => (
                              <div
                                key={opt.id}
                                className="p-2.5 flex flex-wrap items-center gap-3 text-xs"
                              >
                                {field.type === "swatch" && (
                                  <div className="flex items-center gap-1">
                                    <input
                                      type="color"
                                      value={opt.swatch_color || "#000000"}
                                      onChange={(e) =>
                                        handleUpdateOption(fIdx, oIdx, { swatch_color: e.target.value })
                                      }
                                      className="h-7 w-7 rounded-lg border border-stone-300 cursor-pointer p-0.5 bg-white"
                                    />
                                  </div>
                                )}

                                <div className="flex-1 min-w-[140px]">
                                  <input
                                    type="text"
                                    value={opt.label}
                                    onChange={(e) =>
                                      handleUpdateOption(fIdx, oIdx, { label: e.target.value })
                                    }
                                    placeholder="Display Label (e.g. Royal Walnut)"
                                    className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-900"
                                  />
                                </div>

                                <div className="w-32">
                                  <input
                                    type="text"
                                    value={opt.value}
                                    onChange={(e) =>
                                      handleUpdateOption(fIdx, oIdx, { value: e.target.value })
                                    }
                                    placeholder="value_key"
                                    className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-mono text-[11px] text-stone-600"
                                  />
                                </div>

                                <div className="flex items-center gap-1.5 w-32">
                                  <span className="text-stone-400 font-bold">+₹</span>
                                  <input
                                    type="number"
                                    min="0"
                                    value={opt.price_delta}
                                    onChange={(e) =>
                                      handleUpdateOption(fIdx, oIdx, {
                                        price_delta: Math.max(0, Number(e.target.value)),
                                      })
                                    }
                                    placeholder="0"
                                    className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-bold text-stone-900"
                                  />
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleRemoveOption(fIdx, oIdx)}
                                  className="text-stone-400 hover:text-red-600 p-1"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 2: 3D MODEL & PRINTABLE SURFACE */}
          {activeTab === "model" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs space-y-4">
                <h3 className="text-sm font-bold text-stone-900">Assigned 3D Appliance Model</h3>
                <p className="text-xs text-stone-500">
                  Select which verified 3D appliance model will be loaded in the customer Personalisation Studio for this product.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {models.map((m) => {
                    const isSelected = selectedModelId === m.id;
                    return (
                      <div
                        key={m.id}
                        onClick={() => handleSelectModel(m.id)}
                        className={`cursor-pointer rounded-2xl border p-4 transition ${
                          isSelected
                            ? "border-amber-600 bg-amber-50/50 shadow-2xs ring-1 ring-amber-600"
                            : "border-stone-200 bg-white hover:border-stone-300"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold text-stone-900">{m.name}</h4>
                              <span className="font-mono text-[10px] text-stone-500">
                                {m.model_code}
                              </span>
                            </div>
                            <div className="mt-1 flex items-center gap-2">
                              <span
                                className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                                  m.status === "published"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : m.status === "validated"
                                      ? "bg-sky-100 text-sky-800"
                                      : "bg-amber-100 text-amber-900"
                                }`}
                              >
                                {m.status === "published" ? "Approved Model" : m.status === "validated" ? "Calibrated Model" : "Development Prototype"}
                              </span>
                            </div>
                            <p className="text-[11px] text-stone-500 mt-1 line-clamp-2">
                              {m.description || "Domestic flour mill appliance CAD model."}
                            </p>
                          </div>
                          {isSelected && <CheckCircle2 size={18} className="text-amber-600 shrink-0" />}
                        </div>
                        <div className="mt-3 flex items-center gap-3 text-[10px] text-stone-500 border-t border-stone-100 pt-2 font-mono">
                          <span>Mesh: {m.front_mesh_name}</span>
                          <span>•</span>
                          <span>v{m.version}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {models.length === 0 && (
                  <div className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-xs text-stone-500">
                    No 3D models available. Go to{" "}
                    <Link href="/admin/models" className="font-bold text-amber-700 underline">
                      3D Model Registry
                    </Link>{" "}
                    to upload GLB files.
                  </div>
                )}
              </div>

              {/* Printable Surface Target */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs space-y-4">
                <h3 className="text-sm font-bold text-stone-900">Printable Surface Mesh Assignment</h3>
                <p className="text-xs text-stone-500">
                  Select the surface calibration profile that dictates physical printable dimensions (mm) and safe branding boundaries.
                </p>

                {availableSurfaces.length === 0 ? (
                  <p className="text-xs text-stone-400 italic">
                    {selectedModelId
                      ? "No surface profiles defined for this model."
                      : "Select a 3D model above to view available surface meshes."}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {availableSurfaces.map((s) => {
                      const isSelected = selectedSurfaceId === s.id;
                      return (
                        <div
                          key={s.id}
                          onClick={() => setSelectedSurfaceId(s.id)}
                          className={`cursor-pointer rounded-2xl border p-4 transition ${
                            isSelected
                              ? "border-amber-600 bg-amber-50/50 ring-1 ring-amber-600"
                              : "border-stone-200 bg-white hover:border-stone-300"
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="text-xs font-bold text-stone-900">{s.surface_name}</h4>
                              <p className="font-mono text-[10px] text-stone-500 mt-0.5">
                                Target Mesh: {s.mesh_target_name}
                              </p>
                            </div>
                            {isSelected && <CheckCircle2 size={16} className="text-amber-600 shrink-0" />}
                          </div>
                          <div className="mt-2 text-[10px] text-stone-500 border-t border-stone-100 pt-1.5">
                            Printable Area: {s.physical_width_mm} × {s.physical_height_mm} mm
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: RULES & TOOLS */}
          {activeTab === "rules" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs space-y-4">
                <h3 className="text-sm font-bold text-stone-900">Customer Personalisation Capabilities</h3>
                <p className="text-xs text-stone-500">
                  Enable or restrict specific personalization tools for customers customizing this machine.
                </p>

                <div className="space-y-3">
                  <label className="flex items-center justify-between p-3 rounded-xl border border-stone-100 hover:bg-stone-50 cursor-pointer">
                    <div>
                      <span className="text-xs font-bold text-stone-800 block">Allow Customer Photo Uploads</span>
                      <span className="text-[11px] text-stone-500">
                        Permit customers to upload high-resolution family photos or artwork to print on the door.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={allowPhotoUpload}
                      onChange={(e) => setAllowPhotoUpload(e.target.checked)}
                      className="rounded text-amber-600"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl border border-stone-100 hover:bg-stone-50 cursor-pointer">
                    <div>
                      <span className="text-xs font-bold text-stone-800 block">Allow Custom Text &amp; Inscription</span>
                      <span className="text-[11px] text-stone-500">
                        Permit custom family names, blessings, or typography in curated fonts (Cinzel, Playfair).
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={allowTextTools}
                      onChange={(e) => setAllowTextTools(e.target.checked)}
                      className="rounded text-amber-600"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: LIVE PREVIEW */}
          {activeTab === "preview" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-amber-900">Interactive Customer Customizer Preview</h4>
                    <p className="text-[11px] text-amber-700">
                      Real-time calculation of how choices appear and update pricing for this product.
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-stone-500 uppercase font-bold block">Estimated Unit Price</span>
                    <span className="text-base font-display font-bold text-stone-900">
                      ₹{(Number(product.price || 0) + calculatedPreviewDelta).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Dynamic Preview Steps */}
              <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4 shadow-2xs">
                {fields.map((f) => (
                  <div key={f.id} className="space-y-2">
                    <label className="text-xs font-bold text-stone-800 flex items-center justify-between">
                      <span>{f.label}</span>
                      <span className="text-[10px] text-stone-400 font-normal">
                        {f.required ? "Required" : "Optional"}
                      </span>
                    </label>

                    {f.type === "swatch" && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {f.options?.map((opt) => {
                          const isSel = (previewValues[f.id] || f.options?.[0]?.value) === opt.value;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setPreviewValues((p) => ({ ...p, [f.id]: opt.value }))}
                              className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition ${
                                isSel
                                  ? "border-amber-600 bg-amber-50/60 ring-1 ring-amber-600"
                                  : "border-stone-200 bg-white hover:border-stone-300"
                              }`}
                            >
                              <span
                                className="h-5 w-5 rounded-full border border-stone-300 shrink-0"
                                style={{ backgroundColor: opt.swatch_color || "#000" }}
                              />
                              <div className="min-w-0">
                                <span className="text-[11px] font-bold text-stone-900 block truncate">
                                  {opt.label}
                                </span>
                                <span className="text-[10px] text-stone-500">
                                  {opt.price_delta > 0 ? `+₹${opt.price_delta.toLocaleString("en-IN")}` : "Included"}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {f.type === "select" && (
                      <select
                        value={previewValues[f.id] || f.options?.[0]?.value || ""}
                        onChange={(e) => setPreviewValues((p) => ({ ...p, [f.id]: e.target.value }))}
                        className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-900"
                      >
                        {f.options?.map((opt) => (
                          <option key={opt.id} value={opt.value}>
                            {opt.label} {opt.price_delta > 0 ? `(+₹${opt.price_delta.toLocaleString("en-IN")})` : "(Included)"}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-stone-200/80 bg-white px-6 py-3.5">
          <div className="text-xs text-stone-500">
            Target Product: <span className="font-bold text-stone-800">{product.name}</span> (₹{product.price.toLocaleString("en-IN")})
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSaveAction("save_draft")}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 transition shadow-2xs disabled:opacity-50"
            >
              <Save size={13} className="text-amber-700" />
              <span>Save Draft</span>
            </button>
            <button
              type="button"
              onClick={() => handleSaveAction("publish")}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-5 py-2 text-xs font-bold text-white hover:bg-stone-800 transition shadow-xs disabled:opacity-50"
            >
              {saving ? <LoaderCircle size={14} className="animate-spin text-amber-400" /> : <CheckCircle2 size={14} className="text-emerald-400" />}
              <span>Publish Configuration</span>
            </button>
          </div>
        </div>

        {/* Model Replacement Confirmation Dialog */}
        {showModelReplacementWarning && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="max-w-md w-full rounded-2xl bg-white p-6 shadow-2xl border border-amber-300 space-y-4">
              <div className="flex items-center gap-3 text-amber-800">
                <AlertCircle size={24} className="text-amber-600 shrink-0" />
                <h3 className="text-sm font-bold">Confirm 3D Model Replacement</h3>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                This product is already assigned to a 3D model. Changing the model will reassign the active 3D asset in the customer Personalisation Studio.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowModelReplacementWarning(false);
                    setPendingModelId(null);
                  }}
                  className="rounded-xl border border-stone-300 px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmModelReplacement}
                  className="rounded-xl bg-amber-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
                >
                  Confirm Reassignment
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
