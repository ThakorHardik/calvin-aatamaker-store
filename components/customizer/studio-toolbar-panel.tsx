"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Lock,
  Palette,
  Shapes,
  Trash2,
  Type,
  Unlock,
} from "lucide-react";
import type { CanvasLayer, FrontDoorTemplate, PhotoFrameKind, SolidShapeKind } from "@/types/3d-model";
import {
  PHOTO_FRAME_OPTIONS,
  SOLID_SHAPE_OPTIONS,
  getShapeSvgPath,
} from "@/lib/customizer-shapes";
import {
  clearRecentPhotos,
  clearRecentTexts,
  deleteRecentPhoto,
  deleteRecentText,
  listRecentPhotos,
  listRecentTexts,
  saveRecentPhoto,
  saveRecentText,
  type RecentPhotoRecord,
  type RecentTextRecord,
} from "@/lib/3d/recent-library-db";

export type StudioToolKey =
  | "layers"
  | "upload"
  | "text"
  | "shapes"
  | "templates";

export interface StudioTemplateItem {
  id: string;
  name: string;
  styleLabel: string;
  backgroundColor: string;
  previewText: string;
  textColor: string;
}

export const STUDIO_TEMPLATES: StudioTemplateItem[] = [
  {
    id: "tpl-minimal-elegant",
    name: "Minimal Elegant",
    styleLabel: "Warm Ivory · Serif",
    backgroundColor: "#FAF7F2",
    previewText: "THE SHARMA KITCHEN",
    textColor: "#242424",
  },
  {
    id: "tpl-olive-classic",
    name: "Classic Traditional",
    styleLabel: "Olive Graphite · Gold",
    backgroundColor: "#414D43",
    previewText: "GHAR KA SHUDDH ATTA",
    textColor: "#E8D5B7",
  },
  {
    id: "tpl-modern-geometric",
    name: "Modern Geometric",
    styleLabel: "Charcoal · Champagne",
    backgroundColor: "#242424",
    previewText: "CALVIN BESPOKE",
    textColor: "#B18D60",
  },
  {
    id: "tpl-personalised-name",
    name: "Personalised Name",
    styleLabel: "Blush · Crimson",
    backgroundColor: "#FDF3F3",
    previewText: "Patel Family",
    textColor: "#C82026",
  },
];

const BACKGROUND_SWATCHES = [
  "#FAF7F2",
  "#FFFFFF",
  "#242424",
  "#414D43",
  "#B18D60",
  "#C82026",
  "#F2FBF5",
  "#FDF3F3",
  "#E8DED0",
  "#1E293B",
];

interface StudioToolbarPanelProps {
  activeTool: StudioToolKey | null;
  onSelectTool: (tool: StudioToolKey | null) => void;
  layers: CanvasLayer[];
  selectedLayerId: string | null;
  onSelectLayer: (id: string) => void;
  onMoveLayer: (id: string, dir: -1 | 1) => void;
  onToggleLayerVisibility: (id: string) => void;
  onToggleLayerLock: (id: string) => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onUploadImage: (file: File) => void;
  onAddText: (text: string, color: string) => void;
  onUpdateTextLayer?: (id: string, updates: { text?: string; fillColorHex?: string }) => void;
  onAddShape: (shapeKind: SolidShapeKind) => void;
  onAddPhotoFrame: (frameKind: PhotoFrameKind) => void;
  backgroundColor: string;
  onChangeBackground: (color: string) => void;
  onApplyTemplate: (template: FrontDoorTemplate | StudioTemplateItem | null) => void;
}

const TOOLS: Array<{ id: StudioToolKey; label: string; icon: typeof Layers }> = [
  { id: "layers", label: "Layers", icon: Layers },
  { id: "upload", label: "Upload", icon: ImagePlus },
  { id: "text", label: "Text", icon: Type },
  { id: "templates", label: "Templates", icon: LayoutTemplate },
];

export function StudioToolbarPanel({
  activeTool,
  onSelectTool,
  layers,
  selectedLayerId,
  onSelectLayer,
  onMoveLayer,
  onToggleLayerVisibility,
  onToggleLayerLock,
  onDuplicateLayer,
  onDeleteLayer,
  onUploadImage,
  onAddText,
  onUpdateTextLayer,
  onAddShape,
  onAddPhotoFrame,
  backgroundColor,
  onChangeBackground,
  onApplyTemplate,
}: StudioToolbarPanelProps) {
  const [newText, setNewText] = useState("Family Name");
  const [newTextColor, setNewTextColor] = useState("#242424");
  const [pendingTemplate, setPendingTemplate] = useState<
    FrontDoorTemplate | StudioTemplateItem | null | undefined
  >(undefined);
  const [adminTemplates, setAdminTemplates] = useState<FrontDoorTemplate[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [templateCategory, setTemplateCategory] = useState("All");
  const [recentPhotos, setRecentPhotos] = useState<Array<RecentPhotoRecord & { previewUrl: string }>>([]);
  const [recentTexts, setRecentTexts] = useState<RecentTextRecord[]>([]);
  const [confirmClearPhotos, setConfirmClearPhotos] = useState(false);
  const [confirmClearTexts, setConfirmClearTexts] = useState(false);

  const refreshRecentPhotos = async () => {
    const list = await listRecentPhotos();
    setRecentPhotos((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      return list.map((item) => ({ ...item, previewUrl: URL.createObjectURL(item.blob) }));
    });
  };

  const refreshRecentTexts = async () => {
    const list = await listRecentTexts();
    setRecentTexts(list);
  };

  useEffect(() => {
    void refreshRecentPhotos();
    void refreshRecentTexts();
    return () => {
      setRecentPhotos((prev) => {
        prev.forEach((p) => URL.revokeObjectURL(p.previewUrl));
        return [];
      });
    };
  }, []);

  useEffect(() => {
    if (activeTool !== "templates") return;
    let cancelled = false;
    setTemplatesLoading(true);
    fetch("/api/customizer/templates", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          setAdminTemplates(Array.isArray(data.templates) ? data.templates : []);
        }
      })
      .catch(() => {
        if (!cancelled) setAdminTemplates([]);
      })
      .finally(() => {
        if (!cancelled) setTemplatesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTool]);

  return (
    <div className="flex flex-col md:flex-row bg-white border border-[#E8E2D9] rounded-2xl overflow-hidden shadow-xs">
      {/* Left-Side Vertical Toolbar (Scrollable strip on mobile) */}
      <nav
        aria-label="Studio Tools"
        className="flex md:flex-col items-center justify-around md:justify-start gap-1 p-1.5 bg-[#FAF7F2] border-b md:border-b-0 md:border-r border-[#E8E2D9] overflow-x-auto no-scrollbar md:w-[86px] shrink-0"
      >
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(activeTool === tool.id ? null : tool.id)}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl px-2 md:px-1 py-2.5 md:w-full text-[10px] font-semibold transition shrink-0 ${
                isActive
                  ? "bg-white text-[#C82026] shadow-xs border border-[#E8E2D9]"
                  : "text-[#5E5854] hover:text-[#242424] hover:bg-white/60"
              }`}
            >
              <Icon size={18} />
              <span className="whitespace-nowrap leading-tight">{tool.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Contextual Editing Panel (collapsed when activeTool === null) */}
      {activeTool !== null && (
        <div className="p-3.5 w-full md:w-[240px] lg:w-[260px] max-h-[420px] md:max-h-[600px] overflow-y-auto shrink-0">
        {activeTool === "layers" && (
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#242424]">
              Layers ({layers.length})
            </h3>
            {layers.length === 0 ? (
              <p className="text-xs text-[#77716B] py-4">
                No design elements added yet. Use Upload, Text, or Templates to begin.
              </p>
            ) : (
              <div className="space-y-2">
                {layers.map((layer, idx) => {
                  const isSelected = layer.id === selectedLayerId;
                  return (
                    <div
                      key={layer.id}
                      onClick={() => onSelectLayer(layer.id)}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 cursor-pointer transition ${
                        isSelected
                          ? "border-[#C82026] bg-[#FFF8F7]"
                          : "border-[#E8E2D9] bg-[#FAF7F2]"
                      }`}
                    >
                      <span className="text-xs font-semibold text-[#242424] truncate">
                        {layer.name || `${layer.type} ${idx + 1}`}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onMoveLayer(layer.id, -1);
                          }}
                          className="p-1 text-stone-500 hover:text-stone-900"
                          title="Move Up"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onMoveLayer(layer.id, 1);
                          }}
                          className="p-1 text-stone-500 hover:text-stone-900"
                          title="Move Down"
                        >
                          <ArrowDown size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleLayerVisibility(layer.id);
                          }}
                          className="p-1 text-stone-500 hover:text-stone-900"
                          title="Show / Hide"
                        >
                          {layer.visible === false ? <EyeOff size={12} /> : <Eye size={12} />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleLayerLock(layer.id);
                          }}
                          className="p-1 text-stone-500 hover:text-stone-900"
                          title="Lock / Unlock"
                        >
                          {layer.locked ? <Lock size={12} /> : <Unlock size={12} />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateLayer(layer.id);
                          }}
                          className="p-1 text-stone-500 hover:text-stone-900"
                          title="Duplicate"
                        >
                          <Copy size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteLayer(layer.id);
                          }}
                          className="p-1 text-red-500 hover:text-red-700"
                          title="Delete"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTool === "upload" && (
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#242424]">
              Upload Image
            </h3>
            <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#E8E2D9] bg-[#FAF7F2] p-6 text-center cursor-pointer hover:border-[#C82026]/50 transition">
              <ImagePlus size={24} className="text-[#C82026]" />
              <span className="text-xs font-semibold text-[#242424]">
                Click to upload image
              </span>
              <span className="text-[11px] text-[#77716B]">
                PNG, JPG, WebP up to 10 MB
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUploadImage(file);
                    void saveRecentPhoto(file).then(() => refreshRecentPhotos());
                  }
                  e.target.value = "";
                }}
              />
            </label>

            <div className="border-t border-[#EAE3D8] pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#242424]">
                  RECENTLY UPLOADED
                </h4>
                {recentPhotos.length > 0 && !confirmClearPhotos && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearPhotos(true)}
                    className="text-[10px] font-semibold text-[#C82026] hover:underline"
                  >
                    Clear History
                  </button>
                )}
              </div>
              {confirmClearPhotos && (
                <div className="flex items-center justify-between rounded-lg bg-red-50 border border-red-200 px-2.5 py-1.5 text-[10px]">
                  <span className="text-red-800 font-medium">Clear all recent photos?</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await clearRecentPhotos();
                        await refreshRecentPhotos();
                        setConfirmClearPhotos(false);
                      }}
                      className="rounded bg-[#C82026] px-2 py-0.5 text-white font-semibold"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearPhotos(false)}
                      className="rounded border border-stone-300 bg-white px-2 py-0.5 text-stone-700"
                    >
                      No
                    </button>
                  </div>
                </div>
              )}
              <p className="text-[10px] text-[#78716C]">
                Recent items are kept on this device for up to 3 days.
              </p>
              {recentPhotos.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E8E2D9] bg-[#FAF7F2] p-3 text-center text-[11px] text-[#78716C]">
                  No recent photos yet.
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {recentPhotos.map((item) => (
                    <div
                      key={item.id}
                      className="group relative rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const file = new File([item.blob], item.name, { type: item.mimeType });
                          onUploadImage(file);
                          void saveRecentPhoto(file).then(() => refreshRecentPhotos());
                        }}
                        className="block w-full h-16 p-1"
                        title={`Add ${item.name} to door`}
                      >
                        <img
                          src={item.previewUrl}
                          alt={item.name}
                          className="w-full h-full object-contain"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteRecentPhoto(item.id);
                          await refreshRecentPhotos();
                        }}
                        className="absolute top-1 right-1 rounded-full bg-white/90 p-0.5 text-red-600 shadow-xs opacity-0 group-hover:opacity-100 transition"
                        title="Remove from recent"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTool === "text" && (
          <div className="space-y-3">
            {(() => {
              const selectedText = layers.find(
                (l) => l.id === selectedLayerId && l.type === "text",
              );
              if (!selectedText || selectedText.type !== "text") return null;
              const canEdit = !selectedText.locked && selectedText.permissions?.canEditText !== false;
              return (
                <div className="rounded-xl border border-[#C82026]/30 bg-[#FDF8F8] p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#C82026]">
                      Selected Text
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteLayer(selectedText.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2 py-1 text-[10px] font-semibold text-red-700 hover:bg-red-50"
                      title="Delete selected text"
                    >
                      <Trash2 size={11} /> Delete
                    </button>
                  </div>
                  <input
                    type="text"
                    value={selectedText.text}
                    disabled={!canEdit}
                    onChange={(e) =>
                      onUpdateTextLayer?.(selectedText.id, { text: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#E8E2D9] bg-white px-2.5 py-1.5 text-xs text-[#242424] disabled:opacity-50"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] text-[#5E5854]">Colour</label>
                    <input
                      type="color"
                      value={selectedText.fillColorHex}
                      disabled={!canEdit}
                      onChange={(e) =>
                        onUpdateTextLayer?.(selectedText.id, { fillColorHex: e.target.value })
                      }
                      className="h-7 w-10 rounded border border-[#E8E2D9] cursor-pointer disabled:opacity-50"
                    />
                  </div>
                </div>
              );
            })()}
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#242424]">
              Add Text
            </h3>
            <input
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="Enter text..."
              className="w-full rounded-xl border border-[#E8E2D9] px-3 py-2 text-xs text-[#242424]"
            />
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-[#5E5854]">Text Colour</label>
              <input
                type="color"
                value={newTextColor}
                onChange={(e) => setNewTextColor(e.target.value)}
                className="h-8 w-12 rounded border border-[#E8E2D9] cursor-pointer"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                onAddText(newText, newTextColor);
                void saveRecentText({ text: newText, fillColorHex: newTextColor }).then(() =>
                  refreshRecentTexts(),
                );
              }}
              className="w-full rounded-xl bg-[#C82026] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#A6191E] transition"
            >
              Add Text to Door
            </button>

            <div className="border-t border-[#EAE3D8] pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#242424]">
                  RECENTLY USED TEXT
                </h4>
                {recentTexts.length > 0 && !confirmClearTexts && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearTexts(true)}
                    className="text-[10px] font-semibold text-[#C82026] hover:underline"
                  >
                    Clear History
                  </button>
                )}
              </div>
              {confirmClearTexts && (
                <div className="flex items-center justify-between rounded-lg bg-red-50 border border-red-200 px-2.5 py-1.5 text-[10px]">
                  <span className="text-red-800 font-medium">Clear all recent text?</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await clearRecentTexts();
                        await refreshRecentTexts();
                        setConfirmClearTexts(false);
                      }}
                      className="rounded bg-[#C82026] px-2 py-0.5 text-white font-semibold"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearTexts(false)}
                      className="rounded border border-stone-300 bg-white px-2 py-0.5 text-stone-700"
                    >
                      No
                    </button>
                  </div>
                </div>
              )}
              <p className="text-[10px] text-[#78716C]">
                Recent items are kept on this device for up to 3 days.
              </p>
              {recentTexts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E8E2D9] bg-[#FAF7F2] p-3 text-center text-[11px] text-[#78716C]">
                  No recent text yet.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {recentTexts.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] px-2.5 py-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onAddText(item.text, item.fillColorHex);
                          void saveRecentText({ text: item.text, fillColorHex: item.fillColorHex }).then(
                            () => refreshRecentTexts(),
                          );
                        }}
                        className="flex-1 text-left text-xs font-semibold truncate hover:underline"
                        style={{ color: item.fillColorHex }}
                        title="Add text to door"
                      >
                        {item.text}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteRecentText(item.id);
                          await refreshRecentTexts();
                        }}
                        className="p-1 text-red-500 hover:text-red-700"
                        title="Remove from recent"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTool === "shapes" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#242424]">Shapes</h2>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#242424] mb-2.5">
                SOLID SHAPES
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {SOLID_SHAPE_OPTIONS.map((shape) => {
                  const isOval = shape.id === "oval";
                  return (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => onAddShape(shape.id)}
                      title={shape.label}
                      aria-label={`Add ${shape.label} shape`}
                      className="group flex flex-col items-center justify-center gap-1 rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] p-2 text-[10px] font-medium text-[#242424] hover:border-[#C82026] hover:bg-white transition"
                    >
                      <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio={isOval ? "none" : "xMidYMid meet"}
                        className={isOval ? "h-6 w-8" : "h-7 w-7"}
                        aria-hidden="true"
                      >
                        <path
                          d={getShapeSvgPath(shape.id)}
                          fill="#414D43"
                          className="group-hover:fill-[#C82026] transition-colors"
                        />
                      </svg>
                      <span className="truncate w-full text-center text-[10px] text-[#57534E]">
                        {shape.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-[#EAE3D8] pt-4">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#242424] mb-1">
                PHOTO FRAMES
              </h3>
              <p className="text-[11px] leading-snug text-[#78716C] mb-2.5">
                Add a frame, then drop your photo inside — double-click the frame to reposition it.
              </p>
              <div className="grid grid-cols-4 gap-2">
                {PHOTO_FRAME_OPTIONS.map((frame) => {
                  const clipId = `thumb-clip-${frame.id}`;
                  const isLandscape = frame.id === "landscape_rect";
                  const isPortrait = frame.id === "portrait_rect";
                  return (
                    <button
                      key={frame.id}
                      type="button"
                      onClick={() => onAddPhotoFrame(frame.id)}
                      title={`${frame.label} Photo Frame`}
                      aria-label={`Add ${frame.label} photo frame`}
                      className="group flex flex-col items-center justify-center gap-1 rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] p-2 text-[10px] font-medium text-[#242424] hover:border-[#C82026] hover:bg-white transition"
                    >
                      <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio={isLandscape || isPortrait ? "none" : "xMidYMid meet"}
                        className={
                          isLandscape
                            ? "h-5 w-8"
                            : isPortrait
                              ? "h-8 w-5"
                              : "h-7 w-7"
                        }
                        aria-hidden="true"
                      >
                        <defs>
                          <clipPath id={clipId}>
                            <path d={getShapeSvgPath(frame.id)} />
                          </clipPath>
                          <linearGradient id={`grad-${frame.id}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#93C5FD" />
                            <stop offset="58%" stopColor="#DBEAFE" />
                            <stop offset="59%" stopColor="#86EFAC" />
                            <stop offset="100%" stopColor="#4ADE80" />
                          </linearGradient>
                        </defs>
                        <g clipPath={`url(#${clipId})`}>
                          <rect x="0" y="0" width="100" height="100" fill={`url(#grad-${frame.id})`} />
                          <circle cx="72" cy="28" r="10" fill="#FDE047" />
                          <path d="M 10 82 L 38 48 L 62 72 L 78 55 L 95 82 Z" fill="#15803D" opacity="0.65" />
                        </g>
                        <path
                          d={getShapeSvgPath(frame.id)}
                          fill="none"
                          stroke="#C4B5A0"
                          strokeWidth="3"
                          className="group-hover:stroke-[#C82026] transition-colors"
                        />
                      </svg>
                      <span className="truncate w-full text-center text-[10px] text-[#57534E]">
                        {frame.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTool === "templates" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#242424]">
                Templates
              </h3>
              <button
                type="button"
                onClick={() => {
                  if (layers.length > 0) {
                    setPendingTemplate(null);
                  } else {
                    onApplyTemplate(null);
                  }
                }}
                className="text-[11px] font-semibold text-[#C82026] hover:underline"
              >
                Start from Blank
              </button>
            </div>

            {pendingTemplate !== undefined && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2">
                <p className="text-[11px] text-amber-900">
                  Applying this will replace your current layers. Continue?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onApplyTemplate(pendingTemplate);
                      setPendingTemplate(undefined);
                    }}
                    className="rounded-lg bg-[#C82026] px-3 py-1 text-[11px] font-semibold text-white"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingTemplate(undefined)}
                    className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-[11px] font-semibold text-stone-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Category Filters */}
            {adminTemplates.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {["All", ...Array.from(new Set(adminTemplates.map((t) => t.category).filter(Boolean)))].map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTemplateCategory(cat)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
                        templateCategory === cat
                          ? "bg-[#242424] text-white"
                          : "bg-[#FAF7F2] text-[#57534E] border border-[#E8E2D9] hover:border-[#C82026]"
                      }`}
                    >
                      {cat}
                    </button>
                  ),
                )}
              </div>
            )}

            {templatesLoading ? (
              <div className="py-6 text-center text-xs text-stone-500">Loading templates...</div>
            ) : adminTemplates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E8E2D9] bg-[#FAF7F2] p-5 text-center">
                <p className="text-xs font-semibold text-[#242424]">No published templates yet</p>
                <p className="mt-1 text-[11px] text-[#78716C]">
                  Templates published by Admin will appear here for one-click door styling.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {adminTemplates
                  .filter((t) => templateCategory === "All" || t.category === templateCategory)
                  .map((tpl) => (
                    <div
                      key={tpl.id}
                      className="flex flex-col rounded-xl border border-[#E8E2D9] overflow-hidden bg-white hover:border-[#C82026] transition"
                    >
                      <div className="h-24 w-full bg-[#FAF7F2] flex items-center justify-center overflow-hidden p-1.5">
                        {tpl.thumbnail_url ? (
                          <img
                            src={tpl.thumbnail_url}
                            alt={tpl.name}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] font-semibold text-stone-400">
                            {tpl.category}
                          </span>
                        )}
                      </div>
                      <div className="p-2 flex-1 flex flex-col justify-between gap-1.5">
                        <div>
                          <div className="text-[11px] font-bold text-[#242424] truncate">
                            {tpl.name}
                          </div>
                          <div className="text-[10px] text-[#C82026] font-medium">
                            {tpl.category}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (layers.length > 0) {
                              setPendingTemplate(tpl);
                            } else {
                              onApplyTemplate(tpl);
                            }
                          }}
                          className="w-full rounded-lg bg-[#242424] py-1 text-[10px] font-semibold text-white hover:bg-[#C82026] transition"
                        >
                          Apply Template
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
      )}
    </div>
  );
}
