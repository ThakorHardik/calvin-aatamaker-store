"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Copy,
  Eye,
  Globe,
  ImagePlus,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { EditorCanvas } from "@/components/customizer/2d-editor-canvas";
import type {
  CanvasLayer,
  FrontDoorTemplate,
  LayerPermissions,
  PhotoLayer,
  TextLayer,
} from "@/types/3d-model";

const DEFAULT_CATEGORIES = [
  "Floral",
  "Traditional",
  "Modern",
  "Personalised Name",
  "Family",
  "Decorative",
  "Festival",
  "Minimal",
];

const DEFAULT_BRANDING = {
  enabled: true,
  locked: true,
  brand_text: "CALVIN",
  position: "top_right" as const,
  offset_x_mm: 24,
  offset_y_mm: 24,
  width_mm: 90,
  height_mm: 28,
};

const DEFAULT_SAFE_MARGINS = {
  top: 15,
  bottom: 25,
  left: 15,
  right: 15,
  bleed: 3,
};

const FONTS = [
  "Playfair Display",
  "Cinzel, serif",
  "Inter, sans-serif",
  "Montserrat, sans-serif",
  "Noto Serif Devanagari",
];

export function FrontDoorTemplatesManager() {
  const [templates, setTemplates] = useState<FrontDoorTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");

  // Designer state
  const [editingTemplate, setEditingTemplate] = useState<FrontDoorTemplate | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<FrontDoorTemplate | null>(null);
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formCategory, setFormCategory] = useState("Floral");
  const [formStatus, setFormStatus] = useState<"draft" | "published">("draft");
  const [formSortOrder, setFormSortOrder] = useState(0);
  const [formThumbnailUrl, setFormThumbnailUrl] = useState<string | null>(null);
  const [designLayers, setDesignLayers] = useState<CanvasLayer[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);

  // Text & Image quick-add state
  const [newText, setNewText] = useState("The Sharma Family");
  const [newTextColor, setNewTextColor] = useState("#242424");
  const [newTextFont, setNewTextFont] = useState("Playfair Display");

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/templates", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load templates");
      setTemplates(data.templates ?? []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load templates");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  const categories = useMemo(() => {
    const set = new Set(DEFAULT_CATEGORIES);
    templates.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return ["All", ...Array.from(set)];
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      if (categoryFilter !== "All" && t.category !== categoryFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [templates, categoryFilter, statusFilter, searchQuery]);

  const openNewDesigner = () => {
    setEditingTemplate({
      id: "",
      name: "",
      description: "",
      category: "Floral",
      thumbnail_url: null,
      status: "draft",
      sort_order: templates.length + 1,
      background_color: "#FFFFFF",
      layers: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    setFormName("");
    setFormDesc("");
    setFormCategory("Floral");
    setFormStatus("draft");
    setFormSortOrder(templates.length + 1);
    setFormThumbnailUrl(null);
    setDesignLayers([]);
    setSelectedLayerId(null);
  };

  const openEditDesigner = (tpl: FrontDoorTemplate) => {
    setEditingTemplate(tpl);
    setFormName(tpl.name);
    setFormDesc(tpl.description);
    setFormCategory(tpl.category || "Floral");
    setFormStatus(tpl.status);
    setFormSortOrder(tpl.sort_order ?? 0);
    setFormThumbnailUrl(tpl.thumbnail_url);
    setDesignLayers(Array.isArray(tpl.layers) ? tpl.layers : []);
    setSelectedLayerId(null);
  };

  const handleSaveTemplate = async () => {
    if (!formName.trim()) {
      setErrorMsg("Please enter a template name.");
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const firstPhoto = designLayers.find((l): l is PhotoLayer => l.type === "photo");
      const thumb = formThumbnailUrl || firstPhoto?.imageUrl || null;
      const isNew = !editingTemplate?.id;
      const res = await fetch("/api/admin/templates", {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: isNew ? undefined : editingTemplate?.id,
          name: formName.trim(),
          description: formDesc.trim(),
          category: formCategory.trim() || "Floral",
          status: formStatus,
          sort_order: formSortOrder,
          thumbnail_url: thumb,
          background_color: "#FFFFFF",
          layers: designLayers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save template");
      setSuccessMsg(`Template "${formName.trim()}" saved.`);
      setEditingTemplate(null);
      await loadTemplates();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save template");
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicateTemplate = async (tpl: FrontDoorTemplate) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${tpl.name} (Copy)`,
          description: tpl.description,
          category: tpl.category,
          thumbnail_url: tpl.thumbnail_url,
          status: "draft",
          sort_order: tpl.sort_order + 1,
          background_color: tpl.background_color,
          layers: tpl.layers,
        }),
      });
      if (!res.ok) throw new Error("Failed to duplicate template");
      setSuccessMsg(`Duplicated "${tpl.name}".`);
      await loadTemplates();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to duplicate");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (tpl: FrontDoorTemplate) => {
    const nextStatus = tpl.status === "published" ? "draft" : "published";
    const res = await fetch("/api/admin/templates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: tpl.id, status: nextStatus }),
    });
    if (res.ok) {
      setSuccessMsg(`"${tpl.name}" is now ${nextStatus}.`);
      await loadTemplates();
    }
  };

  const handleDeleteTemplate = async (tpl: FrontDoorTemplate) => {
    if (!confirm(`Delete template "${tpl.name}"?`)) return;
    const res = await fetch(`/api/admin/templates?id=${encodeURIComponent(tpl.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSuccessMsg(`Deleted "${tpl.name}".`);
      await loadTemplates();
    }
  };

  const handleUploadArtwork = (file: File) => {
    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!allowed.includes(file.type.toLowerCase())) {
      setErrorMsg("Unsupported file type. Please upload PNG, JPG, or WebP.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg("Image exceeds 10 MB limit.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      const layer: PhotoLayer = {
        id: `tpl-img-${Date.now()}`,
        type: "photo",
        name: file.name,
        imageUrl: dataUrl,
        originalFilename: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
        sourceWidthPx: 1000,
        sourceHeightPx: 1000,
        x: 0.2,
        y: 0.25,
        width: 0.6,
        height: 0.45,
        rotationDeg: 0,
        opacity: 1,
        visible: true,
        locked: false,
        zIndex: designLayers.length + 1,
        permissions: {
          canReplaceImage: true,
          canMove: true,
          canResize: true,
          canRotate: true,
        },
      };
      setDesignLayers((prev) => [...prev, layer]);
      setSelectedLayerId(layer.id);
    };
    reader.readAsDataURL(file);
  };

  const handleAddTextLayer = () => {
    if (!newText.trim()) return;
    const layer: TextLayer = {
      id: `tpl-txt-${Date.now()}`,
      type: "text",
      name: newText.trim().slice(0, 22),
      text: newText.trim(),
      fontFamily: newTextFont,
      fontSizePt: 34,
      fontWeight: "bold",
      fillColorHex: newTextColor,
      textAlign: "center",
      x: 0.15,
      y: 0.44,
      width: 0.7,
      height: 0.12,
      rotationDeg: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: designLayers.length + 1,
      permissions: {
        canEditText: true,
        canMove: true,
        canResize: true,
        canRotate: true,
      },
    };
    setDesignLayers((prev) => [...prev, layer]);
    setSelectedLayerId(layer.id);
  };

  const selectedLayer = designLayers.find((l) => l.id === selectedLayerId) ?? null;

  const updateSelectedPermissions = (patch: Partial<LayerPermissions>) => {
    if (!selectedLayer) return;
    setDesignLayers((prev) =>
      prev.map((l) =>
        l.id === selectedLayer.id
          ? { ...l, permissions: { ...(l.permissions ?? {}), ...patch } }
          : l,
      ),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#242424]">Front Door Templates</h2>
          <p className="text-xs text-[#78716C]">
            Create and publish reusable door templates with per-element customer editing permissions.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewDesigner}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#C82026] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A6191E] transition"
        >
          <Plus size={14} /> Add New Template
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">
          {successMsg}
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search templates..."
            className="w-full rounded-xl border border-[#E8E2D9] bg-white pl-8 pr-3 py-2 text-xs text-[#242424]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-[#E8E2D9] bg-white px-3 py-2 text-xs text-[#242424]"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | "published" | "draft")}
          className="rounded-xl border border-[#E8E2D9] bg-white px-3 py-2 text-xs text-[#242424]"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {/* Template List */}
      {loading ? (
        <div className="flex items-center gap-2 py-10 text-xs text-stone-500">
          <Loader2 size={16} className="animate-spin" /> Loading templates...
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E8E2D9] bg-[#FAF7F2] p-8 text-center">
          <p className="text-sm font-semibold text-[#242424]">No front door templates found</p>
          <p className="mt-1 text-xs text-[#78716C]">
            Click &ldquo;Add New Template&rdquo; to design your first CALVIN door template.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-2xl border border-[#E8E2D9] bg-white p-4 flex flex-col gap-3 shadow-2xs"
            >
              <div className="flex items-start gap-3">
                <div className="h-20 w-14 shrink-0 rounded-lg border border-[#E8E2D9] bg-[#FAF7F2] overflow-hidden flex items-center justify-center">
                  {tpl.thumbnail_url ? (
                    <img
                      src={tpl.thumbnail_url}
                      alt={tpl.name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="text-[10px] text-stone-400">Door</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-sm font-bold text-[#242424]">{tpl.name}</h3>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        tpl.status === "published"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}
                    >
                      {tpl.status === "published" ? "Published" : "Draft"}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-[#C82026]">{tpl.category}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-[#78716C]">{tpl.description}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#F0EAE1]">
                <button
                  type="button"
                  onClick={() => openEditDesigner(tpl)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8E2D9] px-2.5 py-1 text-[11px] font-medium hover:bg-[#FAF7F2]"
                >
                  <Pencil size={12} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTemplate(tpl)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8E2D9] px-2.5 py-1 text-[11px] font-medium hover:bg-[#FAF7F2]"
                >
                  <Eye size={12} /> Preview
                </button>
                <button
                  type="button"
                  onClick={() => void handleDuplicateTemplate(tpl)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8E2D9] px-2.5 py-1 text-[11px] font-medium hover:bg-[#FAF7F2]"
                >
                  <Copy size={12} /> Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => void handleTogglePublish(tpl)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8E2D9] px-2.5 py-1 text-[11px] font-medium hover:bg-[#FAF7F2]"
                >
                  <Globe size={12} /> {tpl.status === "published" ? "Unpublish" : "Publish"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteTemplate(tpl)}
                  className="ml-auto inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Template Designer Modal */}
      {editingTemplate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-6xl rounded-2xl bg-white shadow-2xl border border-[#E8E2D9] overflow-hidden max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E8E2D9] bg-[#FAF7F2]">
              <h3 className="text-sm font-bold text-[#242424]">
                {editingTemplate.id ? `Edit Template: ${editingTemplate.name}` : "New Front Door Template"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTemplate(null)}
                className="p-1.5 rounded-lg hover:bg-stone-200"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Metadata & Element Controls */}
              <div className="lg:col-span-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-[#242424] mb-1">
                      Template Name
                    </label>
                    <input
                      type="text"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g. Golden Floral Heritage"
                      className="w-full rounded-xl border border-[#E8E2D9] px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-[#242424] mb-1">
                      Short Description
                    </label>
                    <input
                      type="text"
                      value={formDesc}
                      onChange={(e) => setFormDesc(e.target.value)}
                      placeholder="Brief description for customers"
                      className="w-full rounded-xl border border-[#E8E2D9] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#242424] mb-1">
                      Category
                    </label>
                    <input
                      list="tpl-categories"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full rounded-xl border border-[#E8E2D9] px-3 py-2 text-xs"
                    />
                    <datalist id="tpl-categories">
                      {DEFAULT_CATEGORIES.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#242424] mb-1">
                      Status
                    </label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as "draft" | "published")}
                      className="w-full rounded-xl border border-[#E8E2D9] px-3 py-2 text-xs"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>
                  </div>
                </div>

                {/* Add Image & Text */}
                <div className="rounded-xl border border-[#E8E2D9] p-3 space-y-3 bg-[#FAF7F2]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#242424]">
                    Add Design Elements
                  </p>
                  <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#B18D60] bg-white px-3 py-2 text-xs font-semibold text-[#242424] cursor-pointer hover:border-[#C82026]">
                    <ImagePlus size={14} /> Upload Artwork (PNG, JPG, WebP)
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadArtwork(f);
                        e.target.value = "";
                      }}
                    />
                  </label>

                  <div className="space-y-2 pt-2 border-t border-[#E8E2D9]">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newText}
                        onChange={(e) => setNewText(e.target.value)}
                        placeholder="Text content..."
                        className="flex-1 rounded-lg border border-[#E8E2D9] bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="color"
                        value={newTextColor}
                        onChange={(e) => setNewTextColor(e.target.value)}
                        className="h-8 w-9 rounded border border-[#E8E2D9]"
                      />
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={newTextFont}
                        onChange={(e) => setNewTextFont(e.target.value)}
                        className="flex-1 rounded-lg border border-[#E8E2D9] bg-white px-2 py-1.5 text-xs"
                      >
                        {FONTS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleAddTextLayer}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#242424] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Type size={12} /> Add Text
                      </button>
                    </div>
                  </div>
                </div>

                {/* Selected Element Permissions */}
                {selectedLayer && (
                  <div className="rounded-xl border border-[#E8E2D9] p-3 space-y-2 bg-white">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-[#242424] truncate">
                        Permissions: {selectedLayer.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setDesignLayers((prev) => prev.filter((l) => l.id !== selectedLayer.id));
                          setSelectedLayerId(null);
                        }}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>

                    <label className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={selectedLayer.locked}
                        onChange={(e) =>
                          setDesignLayers((prev) =>
                            prev.map((l) =>
                              l.id === selectedLayer.id ? { ...l, locked: e.target.checked } : l,
                            ),
                          )
                        }
                      />
                      <Lock size={12} /> Locked / fixed element
                    </label>

                    {selectedLayer.type === "text" && (
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={selectedLayer.permissions?.canEditText !== false}
                          onChange={(e) =>
                            updateSelectedPermissions({ canEditText: e.target.checked })
                          }
                        />
                        Customer can edit text
                      </label>
                    )}

                    {selectedLayer.type === "photo" && (
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={selectedLayer.permissions?.canReplaceImage !== false}
                          onChange={(e) =>
                            updateSelectedPermissions({ canReplaceImage: e.target.checked })
                          }
                        />
                        Customer can replace image
                      </label>
                    )}

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <label className="flex items-center gap-1.5 text-[11px]">
                        <input
                          type="checkbox"
                          checked={selectedLayer.permissions?.canMove !== false}
                          onChange={(e) => updateSelectedPermissions({ canMove: e.target.checked })}
                        />
                        Move
                      </label>
                      <label className="flex items-center gap-1.5 text-[11px]">
                        <input
                          type="checkbox"
                          checked={selectedLayer.permissions?.canResize !== false}
                          onChange={(e) => updateSelectedPermissions({ canResize: e.target.checked })}
                        />
                        Resize
                      </label>
                      <label className="flex items-center gap-1.5 text-[11px]">
                        <input
                          type="checkbox"
                          checked={selectedLayer.permissions?.canRotate !== false}
                          onChange={(e) => updateSelectedPermissions({ canRotate: e.target.checked })}
                        />
                        Rotate
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Live Door Preview */}
              <div className="lg:col-span-7 flex flex-col items-center justify-start bg-[#FAF7F2] rounded-2xl p-4 border border-[#E8E2D9]">
                <EditorCanvas
                  surfaceWidthMm={440}
                  surfaceHeightMm={755}
                  backgroundColor="#FFFFFF"
                  safeMarginsMm={DEFAULT_SAFE_MARGINS}
                  branding={DEFAULT_BRANDING}
                  initialLayers={designLayers}
                  onLayersChange={setDesignLayers}
                  selectedLayerId={selectedLayerId}
                  onSelectLayer={setSelectedLayerId}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 px-5 py-3.5 border-t border-[#E8E2D9] bg-[#FAF7F2]">
              <button
                type="button"
                onClick={() => setEditingTemplate(null)}
                className="rounded-xl border border-[#E8E2D9] bg-white px-4 py-2 text-xs font-semibold text-[#242424]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSaveTemplate()}
                disabled={saving}
                className="rounded-xl bg-[#C82026] px-5 py-2 text-xs font-semibold text-white hover:bg-[#A6191E] disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Template"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#242424]">{previewTemplate.name}</h3>
                <p className="text-xs text-[#78716C]">{previewTemplate.category}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                className="p-1.5 rounded-lg hover:bg-stone-100"
              >
                <X size={16} />
              </button>
            </div>
            <div className="rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] p-4 flex justify-center">
              <EditorCanvas
                surfaceWidthMm={440}
                surfaceHeightMm={755}
                backgroundColor={previewTemplate.background_color || "#FFFFFF"}
                safeMarginsMm={DEFAULT_SAFE_MARGINS}
                branding={DEFAULT_BRANDING}
                initialLayers={previewTemplate.layers}
                onLayersChange={() => {}}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
