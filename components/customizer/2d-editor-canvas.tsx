"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Crop,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Lock,
  LockOpen,
  Move,
  Redo2,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
  ZoomIn,
  Loader2,
  ImageOff,
  RefreshCw,
} from "lucide-react";
import type {
  CanvasLayer,
  PhotoLayer,
  TextLayer,
  ShapeLayer,
  PhotoFrameLayer,
  ProtectedBrandingConfig,
  SafeMarginMm,
} from "@/types/3d-model";
import { getShapeSvgPath } from "@/lib/customizer-shapes";
import {
  DesignHistoryManager,
  computeNormalizedBrandingBox,
  isPlacementSafeFromProtectedBranding,
} from "@/lib/3d/canonical-design";
import { resolveCustomizationAssetUrl, getOrCreateGuestToken } from "@/lib/3d/storage-assets";
import { saveLocalArtworkBlob } from "@/lib/3d/artwork-cache";
import { calculateEffectiveDpi, exportPrintReadyArtwork } from "@/lib/3d/print-export";

interface EditorCanvasProps {
  surfaceWidthMm: number;
  surfaceHeightMm: number;
  backgroundColor?: string;
  safeMarginsMm: SafeMarginMm;
  branding: ProtectedBrandingConfig;
  initialLayers?: CanvasLayer[];
  onLayersChange: (layers: CanvasLayer[]) => void;
  selectedLayerId?: string | null;
  onSelectLayer?: (id: string | null) => void;
  onDesignValidChange?: (isValid: boolean) => void;
}

const CURATED_FONTS = [
  { name: "Cinzel (Classic)", value: "Cinzel, serif" },
  { name: "Playfair Display", value: "'Playfair Display', serif" },
  { name: "Inter (Modern Sans)", value: "Inter, sans-serif" },
  { name: "Montserrat", value: "Montserrat, sans-serif" },
  { name: "Noto Serif Devanagari", value: "'Noto Serif Devanagari', serif" },
];

const PRESET_COLORS = [
  "#1C1917", // Stone Charcoal
  "#B45309", // Amber Gold
  "#1E3A8A", // Royal Blue
  "#14532D", // Forest Green
  "#78350F", // Heritage Copper
  "#FFFFFF", // Crisp White
];

type TransformMode =
  | "move"
  | "resize-tl"
  | "resize-tr"
  | "resize-bl"
  | "resize-br"
  | "resize-t"
  | "resize-b"
  | "resize-l"
  | "resize-r"
  | "rotate"
  | null;

/**
 * Resilient Canvas Photo Element
 * Handles:
 * - Fresh authorized asset URL resolution (re-signing expired tokens)
 * - Complete image preloading & decode before render
 * - Loading placeholder indicator
 * - Non-destructive error state with retry action
 * - High-precision normalized crop rendering
 */
function CanvasPhotoElement({ layer }: { layer: PhotoLayer }) {
  const [loadState, setLoadState] = useState<"loading" | "loaded" | "error">("loading");
  const [resolvedSrc, setResolvedSrc] = useState<string>("");
  const [retryKey, setRetryKey] = useState<number>(0);

  useEffect(() => {
    let isCancelled = false;
    setLoadState("loading");

    const rawTarget = layer.storagePath || layer.imageUrl;
    const freshUrl = resolveCustomizationAssetUrl(rawTarget) || layer.imageUrl;

    if (!freshUrl) {
      setLoadState("error");
      return;
    }

    const img = new Image();
    if (!freshUrl.startsWith("data:") && !freshUrl.startsWith("blob:")) {
      img.crossOrigin = "anonymous";
    }

    img.onload = async () => {
      if (isCancelled) return;
      try {
        await img.decode();
      } catch {}
      if (isCancelled) return;
      setResolvedSrc(freshUrl);
      setLoadState("loaded");
    };

    img.onerror = () => {
      if (isCancelled) return;
      if (
        layer.storagePath &&
        freshUrl !== `/api/customizations/upload?path=${encodeURIComponent(layer.storagePath)}`
      ) {
        const fallbackUrl = `/api/customizations/upload?path=${encodeURIComponent(layer.storagePath)}`;
        const fallbackImg = new Image();
        fallbackImg.crossOrigin = "anonymous";
        fallbackImg.onload = () => {
          if (isCancelled) return;
          setResolvedSrc(fallbackUrl);
          setLoadState("loaded");
        };
        fallbackImg.onerror = () => {
          if (isCancelled) return;
          setLoadState("error");
        };
        fallbackImg.src = fallbackUrl;
      } else {
        setLoadState("error");
      }
    };

    img.src = freshUrl;

    return () => {
      isCancelled = true;
    };
  }, [layer.imageUrl, layer.storagePath, retryKey]);

  if (loadState === "loading") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-stone-900/60 backdrop-blur-xs border border-amber-500/30 rounded-xs text-amber-200 p-1 pointer-events-none">
        <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
        <span className="text-[9px] mt-0.5 font-medium tracking-wide">Loading...</span>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-stone-950/85 border border-red-500/40 rounded-xs p-1 text-center select-none pointer-events-auto">
        <ImageOff className="w-4 h-4 text-red-400 mb-0.5" />
        <span className="text-[9px] font-semibold text-red-200">Image unavailable</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setRetryKey((k) => k + 1);
          }}
          className="mt-1 px-1.5 py-0.5 bg-red-950/80 hover:bg-red-900 border border-red-500/50 rounded text-[8px] font-bold text-red-100 flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw className="w-2 h-2" /> Retry
        </button>
      </div>
    );
  }

  const filterStyle =
    layer.filterPreset === "grayscale"
      ? "grayscale(100%)"
      : layer.filterPreset === "sepia"
      ? "sepia(80%)"
      : layer.filterPreset === "warm"
      ? "sepia(30%) saturate(130%)"
      : "none";

  if (layer.crop) {
    return (
      <div className="relative w-full h-full overflow-hidden pointer-events-none rounded-xs">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolvedSrc}
          alt={layer.name}
          crossOrigin="anonymous"
          style={{
            position: "absolute",
            width: `${100 / Math.max(0.01, layer.crop.width)}%`,
            height: `${100 / Math.max(0.01, layer.crop.height)}%`,
            left: `-${(layer.crop.x / Math.max(0.01, layer.crop.width)) * 100}%`,
            top: `-${(layer.crop.y / Math.max(0.01, layer.crop.height)) * 100}%`,
            objectFit: "fill",
            filter: filterStyle,
          }}
        />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden pointer-events-none rounded-xs">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolvedSrc}
        alt={layer.name}
        crossOrigin="anonymous"
        className="w-full h-full object-cover pointer-events-none"
        style={{
          filter: filterStyle,
          transform: `translate3d(${layer.imageOffsetX ?? 0}%, ${layer.imageOffsetY ?? 0}%, 0) scale(${layer.imageScale ?? 1})`,
          transformOrigin: "center center",
          willChange: "transform",
        }}
      />
    </div>
  );
}

export function EditorCanvas({
  surfaceWidthMm,
  surfaceHeightMm,
  backgroundColor = "#111114",
  safeMarginsMm,
  branding,
  initialLayers = [],
  onLayersChange,
  selectedLayerId: selectedLayerIdProp,
  onSelectLayer,
  onDesignValidChange,
}: EditorCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [layers, setLayers] = useState<CanvasLayer[]>(initialLayers);
  const [internalSelectedLayerId, setInternalSelectedLayerId] = useState<string | null>(
    selectedLayerIdProp ?? null,
  );
  const selectedLayerId =
    selectedLayerIdProp !== undefined ? selectedLayerIdProp : internalSelectedLayerId;
  const setSelectedLayerId = useCallback(
    (id: string | null) => {
      setInternalSelectedLayerId(id);
      onSelectLayer?.(id);
    },
    [onSelectLayer],
  );
  const [aspectLocked, setAspectLocked] = useState(true);
  const [history] = useState(() => new DesignHistoryManager<CanvasLayer[]>(initialLayers));
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);
  const [workspaceZoom, setWorkspaceZoom] = useState(1);
  const [isExportingPrint, setIsExportingPrint] = useState(false);
  const rafRef = useRef<number | null>(null);
  const latestLayersRef = useRef<CanvasLayer[]>(layers);
  latestLayersRef.current = layers;

  // Synchronize external initialLayers when loaded from draft/saved design or modified via StudioToolbarPanel
  const initialLayersRef = useRef<string>(JSON.stringify(initialLayers));
  useEffect(() => {
    const serialized = JSON.stringify(initialLayers);
    if (serialized !== initialLayersRef.current) {
      initialLayersRef.current = serialized;
      setLayers(initialLayers);
      history.pushState(initialLayers);
      setCanUndo(history.canUndo());
      setCanRedo(history.canRedo());
    }
  }, [initialLayers, history]);

  // Dedicated Crop Mode State for Photo Layers
  const [isCropping, setIsCropping] = useState(false);
  const [repositioningFrameId, setRepositioningFrameId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingTextDraft, setEditingTextDraft] = useState<string>("");
  const frameRepositionDragRef = useRef<{
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  } | null>(null);
  const [cropDraft, setCropDraft] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  }>({
    x: 0,
    y: 0,
    width: 1,
    height: 1,
  });

  // Interactive direct transformation drag state
  const dragRef = useRef<{
    mode: TransformMode;
    startX: number;
    startY: number;
    layerInitX: number;
    layerInitY: number;
    layerInitW: number;
    layerInitH: number;
    layerInitRot: number;
    aspectRatio: number;
    centerScreenX: number;
    centerScreenY: number;
    boardWidth: number;
    boardHeight: number;
  } | null>(null);

  // Sync history state
  const updateLayers = useCallback(
    (newLayers: CanvasLayer[]) => {
      initialLayersRef.current = JSON.stringify(newLayers);
      setLayers(newLayers);
      history.pushState(newLayers);
      setCanUndo(history.canUndo());
      setCanRedo(history.canRedo());
      onLayersChange(newLayers);

      // Validate presence of at least one valid custom element
      const hasCustomerContent = newLayers.some(
        (l) => l.visible && l.type !== "locked_branding" && l.type !== "cutout_mask",
      );
      onDesignValidChange?.(hasCustomerContent);
    },
    [history, onLayersChange, onDesignValidChange],
  );

  const handleUndo = () => {
    const prevState = history.undo();
    if (prevState) {
      initialLayersRef.current = JSON.stringify(prevState);
      setLayers(prevState);
      setCanUndo(history.canUndo());
      setCanRedo(history.canRedo());
      onLayersChange(prevState);
    }
  };

  const handleRedo = () => {
    const nextState = history.redo();
    if (nextState) {
      initialLayersRef.current = JSON.stringify(nextState);
      setLayers(nextState);
      setCanUndo(history.canUndo());
      setCanRedo(history.canRedo());
      onLayersChange(nextState);
    }
  };

  const [isFileDragOver, setIsFileDragOver] = useState(false);

  const addPhotoFromFile = (file: File, dropPoint?: { clientX: number; clientY: number }) => {
    const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
    if (!ALLOWED_TYPES.includes(file.type)) {
      setConflictWarning("Unsupported file type. Please drop a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setConflictWarning("Image file is too large (max 15 MB).");
      return;
    }
    const localUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const aspect = img.width / img.height || 1;
      const width = 0.5;
      const height = Math.min(0.8, (width * (surfaceWidthMm / surfaceHeightMm)) / aspect);
      let x = 0.25;
      let y = 0.25;
      if (dropPoint && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const normX = (dropPoint.clientX - rect.left) / (rect.width || 1);
        const normY = (dropPoint.clientY - rect.top) / (rect.height || 1);
        x = Math.max(0.02, Math.min(1 - width - 0.02, normX - width / 2));
        y = Math.max(0.02, Math.min(1 - height - 0.02, normY - height / 2));
      }
      const layerId = `photo-${Date.now()}`;
      const newLayer: PhotoLayer = {
        id: layerId,
        type: "photo",
        name: file.name.slice(0, 20),
        originalFilename: file.name,
        mimeType: file.type || "image/jpeg",
        fileSizeBytes: file.size,
        visible: true,
        locked: false,
        opacity: 1,
        x,
        y,
        width,
        height,
        zIndex: layers.length + 1,
        imageUrl: localUrl,
        sourceWidthPx: img.width,
        sourceHeightPx: img.height,
        rotationDeg: 0,
      };
      updateLayers([...layers, newLayer]);
      setSelectedLayerId(layerId);
      setConflictWarning(null);

      // Upload photo to cloud storage so storagePath is populated
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", "artwork");
      fetch("/api/customizations/upload", {
        method: "POST",
        body: formData,
      })
        .then(async (res) => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok || (!data.storagePath && !data.url)) {
            throw new Error(data.error || "Artwork upload failed.");
          }
          const cloudPath = typeof data.storagePath === "string" ? data.storagePath : data.url;
          const cloudUrl = typeof data.url === "string" ? data.url : localUrl;
          updateLayers(
            [...layers, newLayer].map((l) =>
              l.id === layerId && l.type === "photo"
                ? { ...l, storagePath: cloudPath, imageUrl: cloudUrl }
                : l
            )
          );
        })
        .catch((err) => {
          console.error("Photo upload failed:", err);
          setConflictWarning("Artwork upload failed. Please try re-uploading your image.");
        });
    };
    img.src = localUrl;
  };

  // Add Photo Layer
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    addPhotoFromFile(file);
    e.target.value = "";
  };

  // Add Text Layer
  const handleAddText = () => {
    const newLayer: TextLayer = {
      id: `text-${Date.now()}`,
      type: "text",
      name: "Custom Inscription",
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: layers.length + 1,
      x: 0.2,
      y: 0.6,
      width: 0.6,
      height: 0.08,
      rotationDeg: 0,
      text: "Shree Ganesh Kripa",
      fontFamily: CURATED_FONTS[0].value,
      fontSizePt: 28,
      fillColorHex: "#B45309",
      textAlign: "center",
      fontWeight: "bold",
    };

    const next = [...layers, newLayer];
    updateLayers(next);
    setSelectedLayerId(newLayer.id);
  };

  // Update Active Layer
  const updateSelectedLayer = useCallback(
    (partial: Partial<CanvasLayer>) => {
      if (!selectedLayerId) return;

      const next = layers.map((l) => {
        if (l.id !== selectedLayerId) return l;
        const updated = { ...l, ...partial } as CanvasLayer;

        const check = isPlacementSafeFromProtectedBranding(
          updated,
          branding,
          surfaceWidthMm,
          surfaceHeightMm,
        );
        if (!check.isSafe) {
          setConflictWarning(check.conflictReason || null);
        } else {
          setConflictWarning(null);
        }

        return updated;
      });

      updateLayers(next);
    },
    [layers, selectedLayerId, branding, surfaceWidthMm, surfaceHeightMm, updateLayers],
  );

  // Delete Layer
  const deleteSelectedLayer = () => {
    if (!selectedLayerId) return;
    const next = layers.filter((l) => l.id !== selectedLayerId);
    setSelectedLayerId(null);
    setConflictWarning(null);
    setIsCropping(false);
    updateLayers(next);
  };

  // Toggle Layer Visibility
  const toggleLayerVisibility = (layerId: string) => {
    const next = layers.map((l) => (l.id === layerId ? { ...l, visible: !l.visible } : l));
    updateLayers(next);
  };

  // Layer Reordering
  const moveLayer = (direction: "up" | "down") => {
    if (!selectedLayerId) return;
    const index = layers.findIndex((l) => l.id === selectedLayerId);
    if (index === -1) return;

    const newIndex = direction === "up" ? index + 1 : index - 1;
    if (newIndex < 0 || newIndex >= layers.length) return;

    const reordered = [...layers];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(newIndex, 0, moved);

    const updated = reordered.map((l, i) => ({ ...l, zIndex: i + 1 }));
    updateLayers(updated);
  };

  const selectedLayer = layers.find((l) => l.id === selectedLayerId);

  // Compute Protected Branding Box in Normalized Viewport (120mm x 52.3mm at y=35mm)
  const brandingBox = computeNormalizedBrandingBox(
    branding,
    surfaceWidthMm,
    surfaceHeightMm,
  );

  // ---------------------------------------------------------------------------
  // Keyboard Arrow Keys (Nudge) Support with Form Focus Guard
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedLayerId) return;

      // Ignore when focused inside an input, textarea or contenteditable element
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          (activeEl as HTMLElement).isContentEditable)
      ) {
        return;
      }

      const layer = layers.find((l) => l.id === selectedLayerId);
      if (!layer) return;

      const step = e.shiftKey ? 0.02 : 0.005; // 10px vs 1-2px normalized step

      let dx = 0;
      let dy = 0;

      if (e.key === "ArrowLeft") {
        dx = -step;
      } else if (e.key === "ArrowRight") {
        dx = step;
      } else if (e.key === "ArrowUp") {
        dy = -step;
      } else if (e.key === "ArrowDown") {
        dy = step;
      } else {
        return;
      }

      e.preventDefault();

      const newX = Math.max(0, Math.min(1 - layer.width, layer.x + dx));
      const newY = Math.max(0, Math.min(1 - layer.height, layer.y + dy));

      updateSelectedLayer({ x: newX, y: newY });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedLayerId, layers, updateSelectedLayer]);

  // ---------------------------------------------------------------------------
  // Direct Pointer Drag / Resize / Rotate Event Listeners
  // ---------------------------------------------------------------------------
  const handlePointerDownTransform = (mode: TransformMode, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (!mode || !selectedLayer || !containerRef.current) return;
    if (selectedLayer.locked) return;
    if (mode === "move" && selectedLayer.permissions?.canMove === false) return;
    if (mode === "rotate" && selectedLayer.permissions?.canRotate === false) return;
    if (mode.startsWith("resize") && selectedLayer.permissions?.canResize === false) return;

    const activePointerId = e.pointerId;
    const captureTarget = e.currentTarget as HTMLElement;
    try {
      captureTarget.setPointerCapture?.(activePointerId);
    } catch {}

    const boardRect = containerRef.current.getBoundingClientRect();
    const layerScreenCenterX = boardRect.left + (selectedLayer.x + selectedLayer.width / 2) * boardRect.width;
    const layerScreenCenterY = boardRect.top + (selectedLayer.y + selectedLayer.height / 2) * boardRect.height;
    const aspectRatio = selectedLayer.width / (selectedLayer.height || 1);

    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      layerInitX: selectedLayer.x,
      layerInitY: selectedLayer.y,
      layerInitW: selectedLayer.width,
      layerInitH: selectedLayer.height,
      layerInitRot: selectedLayer.rotationDeg,
      aspectRatio,
      centerScreenX: layerScreenCenterX,
      centerScreenY: layerScreenCenterY,
      boardWidth: boardRect.width || 1,
      boardHeight: boardRect.height || 1,
    };

    const handlePointerMove = (moveEv: PointerEvent) => {
      if (moveEv.pointerId !== activePointerId) return;
      const drag = dragRef.current;
      if (!drag || !selectedLayerId) return;

      const normDeltaX = (moveEv.clientX - drag.startX) / drag.boardWidth;
      const normDeltaY = (moveEv.clientY - drag.startY) / drag.boardHeight;

      let nextX = drag.layerInitX;
      let nextY = drag.layerInitY;
      let nextW = drag.layerInitW;
      let nextH = drag.layerInitH;
      let nextRot = drag.layerInitRot;

      const keepAspect = aspectLocked || selectedLayer.type === "photo";

      if (drag.mode === "move") {
        const minX = Math.min(0, 1 - nextW);
        const maxX = Math.max(0, 1 - nextW);
        const minY = Math.min(0, 1 - nextH);
        const maxY = Math.max(0, 1 - nextH);
        nextX = Math.max(minX, Math.min(maxX, drag.layerInitX + normDeltaX));
        nextY = Math.max(minY, Math.min(maxY, drag.layerInitY + normDeltaY));
      } else if (drag.mode === "resize-br") {
        nextW = Math.max(0.08, drag.layerInitW + normDeltaX);
        if (keepAspect) {
          nextH = nextW / drag.aspectRatio;
        } else {
          nextH = Math.max(0.04, drag.layerInitH + normDeltaY);
        }
      } else if (drag.mode === "resize-bl") {
        const potentialW = Math.max(0.08, drag.layerInitW - normDeltaX);
        nextX = drag.layerInitX + (drag.layerInitW - potentialW);
        nextW = potentialW;
        if (keepAspect) {
          nextH = nextW / drag.aspectRatio;
        } else {
          nextH = Math.max(0.04, drag.layerInitH + normDeltaY);
        }
      } else if (drag.mode === "resize-tr") {
        nextW = Math.max(0.08, drag.layerInitW + normDeltaX);
        if (keepAspect) {
          nextH = nextW / drag.aspectRatio;
          nextY = drag.layerInitY + (drag.layerInitH - nextH);
        } else {
          const potentialH = Math.max(0.04, drag.layerInitH - normDeltaY);
          nextY = drag.layerInitY + (drag.layerInitH - potentialH);
          nextH = potentialH;
        }
      } else if (drag.mode === "resize-tl") {
        const potentialW = Math.max(0.08, drag.layerInitW - normDeltaX);
        nextX = drag.layerInitX + (drag.layerInitW - potentialW);
        nextW = potentialW;
        if (keepAspect) {
          nextH = nextW / drag.aspectRatio;
          nextY = drag.layerInitY + (drag.layerInitH - nextH);
        } else {
          const potentialH = Math.max(0.04, drag.layerInitH - normDeltaY);
          nextY = drag.layerInitY + (drag.layerInitH - potentialH);
          nextH = potentialH;
        }
      } else if (drag.mode === "resize-r") {
        nextW = Math.max(0.08, drag.layerInitW + normDeltaX);
        if (aspectLocked || selectedLayer.type === "photo") {
          nextH = nextW / drag.aspectRatio;
          nextY = drag.layerInitY + (drag.layerInitH - nextH) / 2;
        }
      } else if (drag.mode === "resize-l") {
        const potentialW = Math.max(0.08, drag.layerInitW - normDeltaX);
        nextX = drag.layerInitX + (drag.layerInitW - potentialW);
        nextW = potentialW;
        if (aspectLocked || selectedLayer.type === "photo") {
          nextH = nextW / drag.aspectRatio;
          nextY = drag.layerInitY + (drag.layerInitH - nextH) / 2;
        }
      } else if (drag.mode === "resize-b") {
        nextH = Math.max(0.04, drag.layerInitH + normDeltaY);
        if (aspectLocked || selectedLayer.type === "photo") {
          nextW = nextH * drag.aspectRatio;
          nextX = drag.layerInitX + (drag.layerInitW - nextW) / 2;
        }
      } else if (drag.mode === "resize-t") {
        const potentialH = Math.max(0.04, drag.layerInitH - normDeltaY);
        nextY = drag.layerInitY + (drag.layerInitH - potentialH);
        nextH = potentialH;
        if (aspectLocked || selectedLayer.type === "photo") {
          nextW = nextH * drag.aspectRatio;
          nextX = drag.layerInitX + (drag.layerInitW - nextW) / 2;
        }
      } else if (drag.mode === "rotate") {
        const angleRad = Math.atan2(
          moveEv.clientY - drag.centerScreenY,
          moveEv.clientX - drag.centerScreenX,
        );
        const angleDeg = Math.round((angleRad * 180) / Math.PI + 90);
        nextRot = angleDeg;
      }

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        setLayers((prev) =>
          prev.map((l) =>
            l.id === selectedLayerId
              ? ({
                  ...l,
                  x: nextX,
                  y: nextY,
                  width: nextW,
                  height: nextH,
                  rotationDeg: nextRot,
                } as CanvasLayer)
              : l,
          ),
        );
      });
    };

    const handlePointerUp = (upEv?: PointerEvent) => {
      if (upEv && upEv.pointerId !== activePointerId) return;
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      window.removeEventListener("lostpointercapture", handlePointerUp);
      try {
        if (captureTarget.hasPointerCapture?.(activePointerId)) {
          captureTarget.releasePointerCapture(activePointerId);
        }
      } catch {}
      dragRef.current = null;

      // Commit transformed state to undo/redo history
      setLayers((current) => {
        history.pushState(current);
        setCanUndo(history.canUndo());
        setCanRedo(history.canRedo());
        onLayersChange(current);

        const active = current.find((l) => l.id === selectedLayerId);
        if (active) {
          const check = isPlacementSafeFromProtectedBranding(
            active,
            branding,
            surfaceWidthMm,
            surfaceHeightMm,
          );
          setConflictWarning(check.isSafe ? null : check.conflictReason || null);
        }

        return current;
      });
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    window.addEventListener("lostpointercapture", handlePointerUp);
  };

  // ---------------------------------------------------------------------------
  // Photo Crop Tool Actions
  // ---------------------------------------------------------------------------
  const handleStartCrop = () => {
    if (!selectedLayer || selectedLayer.type !== "photo") return;
    const photo = selectedLayer as PhotoLayer;
    setCropDraft(
      photo.crop || {
        x: 0,
        y: 0,
        width: 1,
        height: 1,
      },
    );
    setIsCropping(true);
  };

  const handleApplyCrop = () => {
    if (!selectedLayer || selectedLayer.type !== "photo") return;
    updateSelectedLayer({ crop: cropDraft });
    setIsCropping(false);
  };

  const handleResetCrop = () => {
    if (!selectedLayer || selectedLayer.type !== "photo") return;
    updateSelectedLayer({ crop: undefined });
    setIsCropping(false);
  };

  // Nudge Helpers for On-Screen D-Pad
  const handleNudge = (dx: number, dy: number) => {
    if (!selectedLayer) return;
    const nextX = Math.max(0, Math.min(1 - selectedLayer.width, selectedLayer.x + dx));
    const nextY = Math.max(0, Math.min(1 - selectedLayer.height, selectedLayer.y + dy));
    updateSelectedLayer({ x: nextX, y: nextY });
  };

  const handleCenterHorizontal = () => {
    if (!selectedLayer) return;
    const nextX = Math.max(0, (1 - selectedLayer.width) / 2);
    updateSelectedLayer({ x: nextX });
  };

  const handleCenterVertical = () => {
    if (!selectedLayer) return;
    const nextY = Math.max(0, (1 - selectedLayer.height) / 2);
    updateSelectedLayer({ y: nextY });
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      {/* 2D Canvas Viewport Column */}
      <div className="flex-1 w-full flex flex-col items-center">
        {/* Contextual Shape / PhotoFrame Bar (only when selected) */}
        <div className="w-full max-w-md mb-1 flex items-center justify-center gap-2 px-1">

          {selectedLayer?.type === "shape" && (
            <div className="flex items-center gap-1.5 bg-white border border-stone-200 rounded-lg px-2 py-1 shadow-2xs">
              <span className="text-[10px] font-semibold text-stone-500 mr-0.5">Colour</span>
              {PRESET_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() =>
                    updateLayers(
                      layers.map((l) =>
                        l.id === selectedLayer.id ? { ...l, fillColorHex: hex } : l,
                      ),
                    )
                  }
                  style={{ backgroundColor: hex }}
                  className={`w-4 h-4 rounded-full border ${
                    (selectedLayer as ShapeLayer).fillColorHex.toLowerCase() === hex.toLowerCase()
                      ? "border-[#C82026] ring-2 ring-[#C82026]/30"
                      : "border-stone-300"
                  }`}
                  title={`Shape colour ${hex}`}
                  aria-label={`Set shape colour ${hex}`}
                />
              ))}
            </div>
          )}

          {selectedLayer?.type === "photo_frame" && (() => {
            const frame = selectedLayer as PhotoFrameLayer;
            const isRepositioning = repositioningFrameId === frame.id;
            return (
              <div className="flex flex-wrap items-center gap-1.5 bg-white border border-stone-200 rounded-lg px-2 py-1 shadow-2xs">
                {frame.imageUrl && !isRepositioning && (
                  <button
                    type="button"
                    onClick={() => setRepositioningFrameId(frame.id)}
                    className="px-2 py-1 rounded text-[11px] font-semibold bg-[#FAF7F2] text-[#242424] border border-[#E8E2D9] hover:border-[#C82026]"
                  >
                    Adjust Photo
                  </button>
                )}
                {isRepositioning && (
                  <>
                    <label className="flex items-center gap-1 text-[10px] font-semibold text-stone-600">
                      Zoom
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={0.1}
                        value={frame.imageScale ?? 1}
                        onChange={(e) =>
                          updateLayers(
                            layers.map((l) =>
                              l.id === frame.id
                                ? { ...frame, imageScale: Number(e.target.value) }
                                : l,
                            ),
                          )
                        }
                        className="w-16 accent-[#C82026]"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateLayers(
                          layers.map((l) =>
                            l.id === frame.id
                              ? { ...frame, imageOffsetX: 0, imageOffsetY: 0, imageScale: 1 }
                              : l,
                          ),
                        )
                      }
                      className="px-1.5 py-0.5 rounded text-[10px] font-medium border border-stone-200 hover:bg-stone-50"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setRepositioningFrameId(null)}
                      className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#C82026] text-white"
                    >
                      Done
                    </button>
                  </>
                )}
                {frame.imageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setRepositioningFrameId(null);
                      updateLayers(
                        layers.map((l) =>
                          l.id === frame.id
                            ? {
                                ...frame,
                                imageUrl: undefined,
                                imageOffsetX: 0,
                                imageOffsetY: 0,
                                imageScale: 1,
                              }
                            : l,
                        ),
                      );
                    }}
                    className="px-2 py-1 rounded text-[11px] font-medium text-red-700 hover:bg-red-50"
                  >
                    Remove Photo
                  </button>
                )}
              </div>
            );
          })()}
        </div>

        {/* Warning Banner */}
        {conflictWarning && (
          <div className="w-full max-w-md mb-3 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900 flex items-center gap-2 shadow-2xs">
            <Lock size={14} className="shrink-0 text-amber-700" />
            <span className="font-medium">{conflictWarning}</span>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_280px] items-start gap-4 w-full min-w-0">
          <div className="w-full min-w-0 flex justify-center">
        {/* Clean Neutral Canvas Surround (no beige backing card) */}
        <div className="w-full flex flex-col items-center justify-center">
          {/* Clean Neutral Stage for V3 Full Front Elevation */}
          <div className="w-full max-w-[346px]">
            <div className="relative">

              {/* The 2D Interactive Board (Canonical Printable Artwork Surface) */}
              <div
                ref={containerRef}
                data-testid="editor-canvas-board"
                onDragEnter={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsFileDragOver(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isFileDragOver) setIsFileDragOver(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (e.currentTarget === e.target) setIsFileDragOver(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsFileDragOver(false);
                  const file = e.dataTransfer?.files?.[0];
                  if (file) {
                    addPhotoFromFile(file, { clientX: e.clientX, clientY: e.clientY });
                  }
                }}
                data-board-container="true"
                className="relative w-full max-w-[320px] sm:max-w-[340px] min-w-[240px] mx-auto rounded-md overflow-hidden select-none"
            style={{
              backgroundColor,
              aspectRatio: "480 / 880",
            }}
            onClick={(e) => {
              // Clear selection only when clicking empty board space
              if (
                e.target === e.currentTarget ||
                (e.target as HTMLElement).getAttribute("data-board-bg") === "true"
              ) {
                if (!isCropping) {
                  setSelectedLayerId(null);
                }
              }
            }}
          >
            {/* Approved V3 Full Front Elevation SVG (Top Assembly to Caster Wheels, no green border) */}
            <img
              src="/door-master/calvin-product-front-elevation-v3.svg"
              alt="CALVIN Aatamaker Front Elevation V3"
              className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain"
              draggable={false}
            />
            {/* Upper Curved Wave / Drawer Recess Mask (z-30 above photo layers so photos never bleed into recess) */}
            <img
              src="/door-master/calvin-product-front-elevation-v3.svg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 h-full w-full object-contain"
              style={{ clipPath: "inset(0 0 92.05% 0)" }}
              draggable={false}
            />
            {/* Fixed Official CALVIN Logo Sticker (Upper-Right Door, Non-Editable) */}
            <img
              id="CALVIN_LOGO_STICKER"
              data-testid="official-calvin-logo"
              src="/images/calvin-aatamaker-logo.png"
              alt="CALVIN"
              className="pointer-events-none select-none absolute right-[8.5%] top-[9.8%] z-30 w-[18.75%] h-auto object-contain rounded-[2px] shadow-xs"
              draggable={false}
            />
            {/* Subtle Matte Powder-Coat Texture Background */}
            {isFileDragOver && (
              <div className="absolute inset-0 z-40 flex items-center justify-center rounded-md border-2 border-dashed border-[#B18D60] bg-[#FAF7F2]/40 pointer-events-none">
                <span className="rounded-full bg-[#414D43] px-3.5 py-1.5 text-xs font-semibold text-white shadow-md">
                  Drop JPG, PNG, or WebP here
                </span>
              </div>
            )}

            {/* Old door background & safe margin text removed — calvin-door-master-v3.svg is the single source of truth */}

            {/* Red dotted branding exclusion box removed */}

            {/* Duplicate lower logo removed — single fixed CALVIN logo lives in the upper header band */}

            {/* Active Canvas Layers (z-20 above front elevation, clipped to printable door above bottom border) */}
            <div
              className="absolute z-20 overflow-hidden"
              style={{ left: "1.25%", top: "7.95%", width: "97.5%", height: "81.93%" }}
            >
              {!layers.some((l) => l.type === "photo" || l.type === "photo_frame") && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <label className="pointer-events-auto cursor-pointer inline-flex items-center gap-2 rounded-full border border-[#D6CEC2] bg-white/95 px-4 py-2.5 text-xs font-semibold text-[#242424] shadow-md hover:border-[#C82026] hover:text-[#C82026] transition">
                    <ImageIcon size={15} />
                    <span>+ Add Photo</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            {layers.map((layer) => {
              if (!layer.visible) return null;
              const isSelected = layer.id === selectedLayerId;

              return (
                <div
                  key={layer.id}
                  data-layer-id={layer.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedLayerId(layer.id);
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedLayerId(layer.id);
                    handlePointerDownTransform("move", e);
                  }}
                  className={`absolute group cursor-move select-none touch-none transition-shadow ${
                    isSelected ? "z-40" : "hover:ring-1 hover:ring-amber-500/50"
                  }`}
                  style={{
                    left: `${layer.x * 100}%`,
                    top: `${layer.y * 100}%`,
                    width: `${layer.width * 100}%`,
                    height: `${layer.height * 100}%`,
                    transform: `rotate(${layer.rotationDeg}deg)`,
                    zIndex: layer.zIndex,
                    opacity: layer.opacity,
                  }}
                >
                  {/* Photo Layer with Resilient Loading, Decoding, Error Recovery & Cropping */}
                  {layer.type === "photo" && (
                    <CanvasPhotoElement layer={layer as PhotoLayer} />
                  )}

                  {/* Text Layer (with direct inline editing on double-click or tap-when-selected) */}
                  {layer.type === "text" && (() => {
                    const txt = layer as TextLayer;
                    const canEditText = !txt.locked && txt.permissions?.canEditText !== false;
                    const isEditingThis = editingTextId === txt.id;
                    const fontSizePx = `${Math.max(12, Math.round(txt.fontSizePt * 0.65))}px`;

                    if (isEditingThis) {
                      return (
                        <input
                          type="text"
                          autoFocus
                          value={editingTextDraft}
                          onChange={(e) => setEditingTextDraft(e.target.value)}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const nextVal = editingTextDraft.trim() || txt.text;
                              updateLayers(
                                layers.map((l) =>
                                  l.id === txt.id
                                    ? { ...txt, text: nextVal, name: nextVal.slice(0, 20) }
                                    : l,
                                ),
                              );
                              setEditingTextId(null);
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              setEditingTextId(null);
                            }
                          }}
                          onBlur={() => {
                            const nextVal = editingTextDraft.trim() || txt.text;
                            if (nextVal !== txt.text) {
                              updateLayers(
                                layers.map((l) =>
                                  l.id === txt.id
                                    ? { ...txt, text: nextVal, name: nextVal.slice(0, 20) }
                                    : l,
                                ),
                              );
                            }
                            setEditingTextId(null);
                          }}
                          className="w-full h-full bg-white/90 px-1 font-bold outline-none ring-2 ring-[#C82026] rounded-xs"
                          style={{
                            fontFamily: txt.fontFamily,
                            color: txt.fillColorHex,
                            textAlign: txt.textAlign,
                            fontSize: fontSizePx,
                          }}
                        />
                      );
                    }

                    return (
                      <div
                        onDoubleClick={(e) => {
                          if (!canEditText) return;
                          e.stopPropagation();
                          setEditingTextId(txt.id);
                          setEditingTextDraft(txt.text);
                        }}
                        onClick={(e) => {
                          if (isSelected && canEditText) {
                            e.stopPropagation();
                            setEditingTextId(txt.id);
                            setEditingTextDraft(txt.text);
                          }
                        }}
                        className="w-full h-full flex items-center justify-center font-bold px-1 overflow-hidden"
                        style={{
                          fontFamily: txt.fontFamily,
                          color: txt.fillColorHex,
                          textAlign: txt.textAlign,
                          fontSize: fontSizePx,
                        }}
                      >
                        {txt.text}
                      </div>
                    );
                  })()}

                  {/* Solid Shape Layer */}
                  {layer.type === "shape" && (
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio={layer.shapeKind === "oval" ? "none" : "xMidYMid meet"}
                      className="w-full h-full pointer-events-none"
                    >
                      <path
                        d={getShapeSvgPath(layer.shapeKind)}
                        fill={layer.fillColorHex}
                        stroke={layer.strokeColorHex || "none"}
                        strokeWidth={layer.strokeWidthPx || 0}
                      />
                    </svg>
                  )}

                  {/* Photo Frame Layer with SVG ClipPath & Direct Drop/Reposition */}
                  {layer.type === "photo_frame" && (() => {
                    const frame = layer as PhotoFrameLayer;
                    const clipId = `canvas-frame-clip-${frame.id}`;
                    const isRect =
                      frame.frameKind === "landscape_rect" ||
                      frame.frameKind === "portrait_rect" ||
                      frame.frameKind === "rounded_rect" ||
                      frame.frameKind === "square";
                    const isRepositioningThis = repositioningFrameId === frame.id;
                    const scale = frame.imageScale ?? 1;
                    const offX = frame.imageOffsetX ?? 0;
                    const offY = frame.imageOffsetY ?? 0;

                    return (
                      <div
                        className="w-full h-full relative"
                        onDoubleClick={(e) => {
                          if (!frame.imageUrl) return;
                          e.stopPropagation();
                          setSelectedLayerId(frame.id);
                          setRepositioningFrameId(frame.id);
                        }}
                        onDragOver={(e) => {
                          if (e.dataTransfer.types.includes("Files")) {
                            e.preventDefault();
                            e.stopPropagation();
                            setIsFileDragOver(false);
                          }
                        }}
                        onDrop={(e) => {
                          setIsFileDragOver(false);
                          const file = e.dataTransfer.files?.[0];
                          if (!file) return;
                          e.preventDefault();
                          e.stopPropagation();
                          const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
                          if (!allowedTypes.includes(file.type.toLowerCase())) {
                            setConflictWarning("Unsupported format. Please drop a PNG, JPG, or WebP image.");
                            return;
                          }
                          if (file.size > 10 * 1024 * 1024) {
                            setConflictWarning("Image exceeds 10 MB limit.");
                            return;
                          }
                          const localUrl = URL.createObjectURL(file);
                          updateLayers(
                            layers.map((l) =>
                              l.id === frame.id
                                ? {
                                    ...frame,
                                    imageUrl: localUrl,
                                    originalFilename: file.name,
                                    mimeType: file.type,
                                    fileSizeBytes: file.size,
                                    imageOffsetX: 0,
                                    imageOffsetY: 0,
                                    imageScale: 1,
                                  }
                                : l,
                            ),
                          );
                          setSelectedLayerId(frame.id);
                          setConflictWarning(null);
                        }}
                        onPointerDown={(e) => {
                          if (!isRepositioningThis) return;
                          e.stopPropagation();
                          frameRepositionDragRef.current = {
                            startX: e.clientX,
                            startY: e.clientY,
                            origOffsetX: offX,
                            origOffsetY: offY,
                          };
                        }}
                        onPointerMove={(e) => {
                          if (!isRepositioningThis || !frameRepositionDragRef.current) return;
                          e.stopPropagation();
                          const dx = (e.clientX - frameRepositionDragRef.current.startX) * 0.4;
                          const dy = (e.clientY - frameRepositionDragRef.current.startY) * 0.4;
                          const nextX = Math.max(-50, Math.min(50, frameRepositionDragRef.current.origOffsetX + dx));
                          const nextY = Math.max(-50, Math.min(50, frameRepositionDragRef.current.origOffsetY + dy));
                          if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
                          rafRef.current = requestAnimationFrame(() => {
                            rafRef.current = null;
                            setLayers((prev) =>
                              prev.map((l) =>
                                l.id === frame.id
                                  ? { ...(l as PhotoFrameLayer), imageOffsetX: nextX, imageOffsetY: nextY }
                                  : l,
                              ),
                            );
                          });
                        }}
                        onPointerUp={() => {
                          if (frameRepositionDragRef.current) {
                            frameRepositionDragRef.current = null;
                            updateLayers(latestLayersRef.current);
                          }
                        }}
                      >
                        <svg
                          viewBox="0 0 100 100"
                          preserveAspectRatio={isRect ? "none" : "xMidYMid meet"}
                          className={`w-full h-full ${isRepositioningThis ? "cursor-move" : "pointer-events-none"}`}
                        >
                          <defs>
                            <clipPath id={clipId}>
                              <path d={getShapeSvgPath(frame.frameKind)} />
                            </clipPath>
                          </defs>
                          {frame.imageUrl ? (
                            <g clipPath={`url(#${clipId})`}>
                              <image
                                href={frame.imageUrl}
                                x={offX}
                                y={offY}
                                width="100"
                                height="100"
                                preserveAspectRatio="xMidYMid slice"
                                transform={`translate(50 50) scale(${scale}) translate(-50 -50)`}
                              />
                            </g>
                          ) : (
                            <g>
                              <path
                                d={getShapeSvgPath(frame.frameKind)}
                                fill="#F5F0E8"
                                stroke="#B18D60"
                                strokeWidth="2.5"
                                strokeDasharray="5 3"
                              />
                              <rect x="42" y="34" width="16" height="12" rx="2" fill="none" stroke="#78716C" strokeWidth="1.8" />
                              <circle cx="47" cy="39" r="1.5" fill="#78716C" />
                              <path d="M 43 44 L 48 40 L 52 43 L 55 41 L 57 44" fill="none" stroke="#78716C" strokeWidth="1.5" />
                              <text
                                x="50"
                                y="56"
                                textAnchor="middle"
                                fontSize="7.5"
                                fontWeight="600"
                                fill="#44403C"
                              >
                                Drop your photo here
                              </text>
                              <text
                                x="50"
                                y="65"
                                textAnchor="middle"
                                fontSize="5.5"
                                fill="#78716C"
                              >
                                JPG, PNG, WebP
                              </text>
                            </g>
                          )}
                          {isRepositioningThis && (
                            <path
                              d={getShapeSvgPath(frame.frameKind)}
                              fill="none"
                              stroke="#C82026"
                              strokeWidth="3"
                            />
                          )}
                        </svg>
                      </div>
                    );
                  })()}

                  {/* Canva-Style Selection Bounding Box & 8 Resize Handles + Rotation Handle */}
                  {isSelected && !isCropping && (
                    <div className="absolute inset-0 border-2 border-amber-500 pointer-events-none">
                      {/* Rotation Handle & Connecting Stem */}
                      <div className="absolute -top-7 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-auto">
                        <div
                          onPointerDown={(e) => handlePointerDownTransform("rotate", e)}
                          className="w-5 h-5 rounded-full bg-white border-2 border-amber-600 shadow-md cursor-grab active:cursor-grabbing flex items-center justify-center hover:scale-125 transition-transform"
                          title="Rotate Element"
                        >
                          <RotateCw size={10} className="text-amber-700" />
                        </div>
                        <div className="w-0.5 h-2 bg-amber-500" />
                      </div>

                      {/* 4 Corner Resize Handles */}
                      <div
                        onPointerDown={(e) => handlePointerDownTransform("resize-tl", e)}
                        className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-white border-2 border-amber-600 rounded-xs shadow-xs cursor-nwse-resize pointer-events-auto hover:scale-125 transition-transform"
                      />
                      <div
                        onPointerDown={(e) => handlePointerDownTransform("resize-tr", e)}
                        className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-white border-2 border-amber-600 rounded-xs shadow-xs cursor-nesw-resize pointer-events-auto hover:scale-125 transition-transform"
                      />
                      <div
                        onPointerDown={(e) => handlePointerDownTransform("resize-bl", e)}
                        className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-white border-2 border-amber-600 rounded-xs shadow-xs cursor-nesw-resize pointer-events-auto hover:scale-125 transition-transform"
                      />
                      <div
                        onPointerDown={(e) => handlePointerDownTransform("resize-br", e)}
                        className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-white border-2 border-amber-600 rounded-xs shadow-xs cursor-nwse-resize pointer-events-auto hover:scale-125 transition-transform"
                      />

                      {/* 4 Edge Resize Handles */}
                      <div
                        onPointerDown={(e) => handlePointerDownTransform("resize-t", e)}
                        className="absolute -top-1 left-1/2 -translate-x-1/2 w-4 h-2 bg-white border border-amber-600 rounded-xs shadow-xs cursor-ns-resize pointer-events-auto hover:scale-125 transition-transform"
                      />
                      <div
                        onPointerDown={(e) => handlePointerDownTransform("resize-b", e)}
                        className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-2 bg-white border border-amber-600 rounded-xs shadow-xs cursor-ns-resize pointer-events-auto hover:scale-125 transition-transform"
                      />
                      <div
                        onPointerDown={(e) => handlePointerDownTransform("resize-l", e)}
                        className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-4 bg-white border border-amber-600 rounded-xs shadow-xs cursor-ew-resize pointer-events-auto hover:scale-125 transition-transform"
                      />
                      <div
                        onPointerDown={(e) => handlePointerDownTransform("resize-r", e)}
                        className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-4 bg-white border border-amber-600 rounded-xs shadow-xs cursor-ew-resize pointer-events-auto hover:scale-125 transition-transform"
                      />
                    </div>
                  )}
                </div>
              );
            })}
            </div>

            {/* Interactive Photo Crop Overlay Modal */}
            {isCropping && selectedLayer && selectedLayer.type === "photo" && (
              <div data-testid="crop-overlay" className="absolute inset-0 bg-black/90 backdrop-blur-xs z-50 flex flex-col p-3">
                <div className="flex items-center justify-between text-white text-xs mb-2">
                  <span className="font-bold flex items-center gap-1.5 text-amber-400">
                    <Crop size={14} /> Crop & Framing
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="btn-reset-crop"
                      onClick={handleResetCrop}
                      className="px-2 py-0.5 rounded text-[10px] text-stone-300 hover:text-white border border-stone-700 transition"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCropping(false)}
                      className="p-1 rounded text-stone-400 hover:text-white transition"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>

                {/* Crop Visual Adjustment Box */}
                <div className="relative flex-1 flex items-center justify-center overflow-hidden border border-stone-800 rounded-lg bg-stone-950 p-2">
                  <div className="relative max-w-full max-h-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        resolveCustomizationAssetUrl(
                          (selectedLayer as PhotoLayer).storagePath || selectedLayer.imageUrl
                        ) || selectedLayer.imageUrl
                      }
                      alt="Crop preview"
                      crossOrigin="anonymous"
                      className="max-h-[220px] w-auto object-contain select-none"
                    />
                    {/* Highlighted Crop Area Box */}
                    <div
                      className="absolute border-2 border-amber-400 bg-amber-400/25 shadow-lg"
                      style={{
                        left: `${cropDraft.x * 100}%`,
                        top: `${cropDraft.y * 100}%`,
                        width: `${cropDraft.width * 100}%`,
                        height: `${cropDraft.height * 100}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Crop Dimension Sliders */}
                <div className="mt-2 space-y-2 text-[10px] text-stone-300">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <ZoomIn size={11} className="text-amber-400" />
                      Horizontal Width:
                    </span>
                    <span className="font-mono text-amber-300">{Math.round(cropDraft.width * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={cropDraft.width}
                    onChange={(e) => {
                      const w = Number(e.target.value);
                      setCropDraft((prev) => ({
                        ...prev,
                        width: w,
                        x: Math.min(prev.x, 1 - w),
                      }));
                    }}
                    className="w-full accent-amber-500 h-1"
                  />

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <ZoomIn size={11} className="text-amber-400" />
                      Vertical Height:
                    </span>
                    <span className="font-mono text-amber-300">{Math.round(cropDraft.height * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={cropDraft.height}
                    onChange={(e) => {
                      const h = Number(e.target.value);
                      setCropDraft((prev) => ({
                        ...prev,
                        height: h,
                        y: Math.min(prev.y, 1 - h),
                      }));
                    }}
                    className="w-full accent-amber-500 h-1"
                  />
                </div>

                <div className="mt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCropping(false)}
                    className="px-3 py-1 rounded-lg bg-stone-800 text-stone-200 text-xs font-semibold hover:bg-stone-700 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    data-testid="btn-apply-crop"
                    onClick={handleApplyCrop}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-500 transition shadow-xs"
                  >
                    <Check size={13} />
                    Apply Crop
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* One-Handed Mobile Quick Controls for Selected Layer */}
        {selectedLayer && (
          <div className="mt-2 w-full max-w-md rounded-2xl border border-[#E8E2D9] bg-white p-2.5 shadow-xs md:hidden space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#242424] truncate">
                {selectedLayer.name}
              </span>
              <span className="text-[10px] text-[#78716C] shrink-0">
                Drag to move • Pull corner to resize
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-semibold text-stone-600 shrink-0">Size</span>
              <input
                type="range"
                min={0.15}
                max={2}
                step={0.05}
                disabled={selectedLayer.locked}
                value={selectedLayer.width}
                onChange={(e) => {
                  const nextW = Number(e.target.value);
                  const ratio = selectedLayer.width / (selectedLayer.height || 1);
                  updateSelectedLayer({
                    width: nextW,
                    height: selectedLayer.type === "photo" ? nextW / ratio : selectedLayer.height,
                  });
                }}
                className="flex-1 accent-[#C82026]"
              />
            </div>
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                disabled={selectedLayer.locked}
                onClick={() => updateSelectedLayer({ rotationDeg: (selectedLayer.rotationDeg || 0) - 15 })}
                className="flex-1 rounded-lg border border-stone-200 py-1.5 text-[11px] font-semibold text-stone-700 disabled:opacity-40"
              >
                ↺ -15°
              </button>
              <button
                type="button"
                disabled={selectedLayer.locked}
                onClick={() => updateSelectedLayer({ rotationDeg: (selectedLayer.rotationDeg || 0) + 15 })}
                className="flex-1 rounded-lg border border-stone-200 py-1.5 text-[11px] font-semibold text-stone-700 disabled:opacity-40"
              >
                ↻ +15°
              </button>
              <button
                type="button"
                onClick={() => updateSelectedLayer({ locked: !selectedLayer.locked })}
                className="flex-1 rounded-lg border border-stone-200 py-1.5 text-[11px] font-semibold text-stone-700"
              >
                {selectedLayer.locked ? "Unlock" : "Lock"}
              </button>
              <button
                type="button"
                onClick={() => {
                  updateLayers(layers.filter((l) => l.id !== selectedLayer.id));
                  setSelectedLayerId(null);
                }}
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-[11px] font-semibold text-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        )}

        {/* Floating Undo (Left) & Redo (Right) + Bottom Zoom/Export Toolbar */}
        <div className="mt-2 flex items-center justify-center gap-3">
          <button
            type="button"
            data-testid="btn-undo"
            onClick={handleUndo}
            disabled={!canUndo}
            className="h-9 w-9 rounded-full border border-stone-200 bg-white text-stone-700 hover:border-[#C82026] hover:text-[#C82026] disabled:opacity-40 transition shadow-xs flex items-center justify-center"
            title="Undo"
          >
            <Undo2 size={15} />
          </button>

          <div className="flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-2.5 py-1 shadow-xs">
            <button
              type="button"
              onClick={() => setWorkspaceZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
              className="px-1.5 text-xs font-bold text-stone-700 hover:text-[#C82026]"
              title="Zoom Out Workspace"
            >
              -
            </button>
            <span className="min-w-[38px] text-center text-[11px] font-semibold text-stone-700">
              {Math.round(workspaceZoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setWorkspaceZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
              className="px-1.5 text-xs font-bold text-stone-700 hover:text-[#C82026]"
              title="Zoom In Workspace"
            >
              +
            </button>
            {workspaceZoom !== 1 && (
              <button
                type="button"
                onClick={() => setWorkspaceZoom(1)}
                className="ml-0.5 text-[10px] font-semibold text-[#C82026] hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={isExportingPrint || layers.length === 0}
            onClick={async () => {
              setIsExportingPrint(true);
              try {
                const res = await exportPrintReadyArtwork(layers, backgroundColor);
                const a = document.createElement("a");
                a.href = res.dataUrl;
                a.download = `calvin-door-print-${res.widthPx}x${res.heightPx}-${res.dpi}dpi.png`;
                a.click();
              } catch {
                setConflictWarning("Failed to export print-ready PNG.");
              } finally {
                setIsExportingPrint(false);
              }
            }}
            className="rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-[11px] font-semibold text-stone-700 hover:border-[#C82026] hover:text-[#C82026] disabled:opacity-40 transition shadow-xs"
            title="Export 300 DPI Print-Ready PNG"
          >
            {isExportingPrint ? "Exporting..." : "Export Print PNG"}
          </button>

          <button
            type="button"
            data-testid="btn-redo"
            onClick={handleRedo}
            disabled={!canRedo}
            className="h-9 w-9 rounded-full border border-stone-200 bg-white text-stone-700 hover:border-[#C82026] hover:text-[#C82026] disabled:opacity-40 transition shadow-xs flex items-center justify-center"
            title="Redo"
          >
            <Redo2 size={15} />
          </button>
        </div>

      </div>

      </div>
      </div>
      </div>
      </div>
    </div>
  );
}
