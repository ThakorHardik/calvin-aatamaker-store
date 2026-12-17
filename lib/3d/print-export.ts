import doorSpec from "@/public/door-master/calvin-door-print-spec-v2-refined.json";
import { getShapeSvgPath } from "@/lib/customizer-shapes";
import type {
  CanvasLayer,
  PhotoFrameLayer,
  PhotoLayer,
  ShapeLayer,
  TextLayer,
} from "@/types/3d-model";

export interface PrintSpecConfig {
  printableWidthMm: number;
  printableHeightMm: number;
  defaultDpi: number;
  isProvisional: boolean;
}

export function getPrintSpecConfig(dpiOverride?: number): PrintSpecConfig {
  const printableWidthMm = Number(doorSpec?.printableAreaMm?.width ?? 360);
  const printableHeightMm = Number(doorSpec?.printableAreaMm?.height ?? 725);
  return {
    printableWidthMm,
    printableHeightMm,
    defaultDpi: dpiOverride ?? 300,
    isProvisional: true,
  };
}

export interface PrintQualityResult {
  effectiveDpi: number;
  quality: "high" | "good" | "low";
  label: string;
  warningMessage: string | null;
}

/**
 * Computes effective print DPI from original image pixel dimensions
 * and the physical area the layer occupies on the printable door.
 */
export function calculateEffectiveDpi(
  sourceWidthPx: number,
  sourceHeightPx: number,
  layerWidthNorm: number,
  layerHeightNorm: number,
  imageScale = 1,
  printableWidthMm = 360,
  printableHeightMm = 725,
): PrintQualityResult {
  const safeW = Math.max(1, sourceWidthPx || 1000);
  const safeH = Math.max(1, sourceHeightPx || 1000);
  const physWidthIn = Math.max(0.1, (layerWidthNorm * printableWidthMm) / 25.4);
  const physHeightIn = Math.max(0.1, (layerHeightNorm * printableHeightMm) / 25.4);
  const scale = Math.max(0.1, imageScale || 1);

  const dpiX = safeW / (physWidthIn * scale);
  const dpiY = safeH / (physHeightIn * scale);
  const effectiveDpi = Math.round(Math.min(dpiX, dpiY));

  if (effectiveDpi >= 250) {
    return {
      effectiveDpi,
      quality: "high",
      label: `High print quality (${effectiveDpi} DPI)`,
      warningMessage: null,
    };
  }
  if (effectiveDpi >= 150) {
    return {
      effectiveDpi,
      quality: "good",
      label: `Good print quality (${effectiveDpi} DPI)`,
      warningMessage: null,
    };
  }
  return {
    effectiveDpi,
    quality: "low",
    label: `Low resolution (${effectiveDpi} DPI)`,
    warningMessage:
      "Low resolution — image may appear blurry when printed. Reduce zoom or use a higher-resolution photo.",
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export interface PrintExportResult {
  dataUrl: string;
  widthPx: number;
  heightPx: number;
  dpi: number;
  printableWidthMm: number;
  printableHeightMm: number;
}

/**
 * Renders the final print-ready PNG from original source images and
 * layer transformation metadata at the configured print DPI (default 300 DPI).
 */
export async function exportPrintReadyArtwork(
  layers: CanvasLayer[],
  backgroundColor = "#FFFFFF",
  dpiOverride?: number,
): Promise<PrintExportResult> {
  const spec = getPrintSpecConfig(dpiOverride);
  const widthPx = Math.round((spec.printableWidthMm / 25.4) * spec.defaultDpi);
  const heightPx = Math.round((spec.printableHeightMm / 25.4) * spec.defaultDpi);

  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize 2D print export context.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // Printable door background
  ctx.fillStyle = backgroundColor || "#FFFFFF";
  ctx.fillRect(0, 0, widthPx, heightPx);

  const sorted = [...layers]
    .filter((l) => l.visible && l.type !== "cutout_mask")
    .sort((a, b) => a.zIndex - b.zIndex);

  for (const layer of sorted) {
    const lx = layer.x * widthPx;
    const ly = layer.y * heightPx;
    const lw = layer.width * widthPx;
    const lh = layer.height * heightPx;
    const cx = lx + lw / 2;
    const cy = ly + lh / 2;

    ctx.save();
    ctx.globalAlpha = layer.opacity ?? 1;
    ctx.translate(cx, cy);
    if (layer.rotationDeg) {
      ctx.rotate((layer.rotationDeg * Math.PI) / 180);
    }

    if (layer.type === "photo") {
      const photo = layer as PhotoLayer;
      try {
        const img = await loadImage(photo.imageUrl);
        ctx.beginPath();
        ctx.rect(-lw / 2, -lh / 2, lw, lh);
        ctx.clip();
        const scale = photo.imageScale ?? 1;
        const offX = ((photo.imageOffsetX ?? 0) / 100) * lw;
        const offY = ((photo.imageOffsetY ?? 0) / 100) * lh;
        ctx.translate(offX, offY);
        ctx.scale(scale, scale);
        ctx.drawImage(img, -lw / 2, -lh / 2, lw, lh);
      } catch {
        // Skip unreachable image
      }
    } else if (layer.type === "shape") {
      const shape = layer as ShapeLayer;
      const path2d = new Path2D(getShapeSvgPath(shape.shapeKind));
      ctx.save();
      ctx.translate(-lw / 2, -lh / 2);
      ctx.scale(lw / 100, lh / 100);
      ctx.fillStyle = shape.fillColorHex;
      ctx.fill(path2d);
      ctx.restore();
    } else if (layer.type === "photo_frame") {
      const frame = layer as PhotoFrameLayer;
      if (frame.imageUrl) {
        try {
          const img = await loadImage(frame.imageUrl);
          const path2d = new Path2D(getShapeSvgPath(frame.frameKind));
          ctx.save();
          ctx.translate(-lw / 2, -lh / 2);
          ctx.scale(lw / 100, lh / 100);
          ctx.clip(path2d);
          const scale = frame.imageScale ?? 1;
          const offX = frame.imageOffsetX ?? 0;
          const offY = frame.imageOffsetY ?? 0;
          ctx.translate(50 + offX, 50 + offY);
          ctx.scale(scale, scale);
          ctx.translate(-50, -50);
          ctx.drawImage(img, 0, 0, 100, 100);
          ctx.restore();
        } catch {
          // Skip unreachable image
        }
      }
    } else if (layer.type === "text") {
      const txt = layer as TextLayer;
      const fontSizePx = Math.max(24, Math.round((txt.fontSizePt / 72) * spec.defaultDpi));
      ctx.fillStyle = txt.fillColorHex || "#242424";
      ctx.font = `${txt.fontWeight === "bold" ? "bold " : ""}${fontSizePx}px ${txt.fontFamily || "serif"}`;
      ctx.textAlign = txt.textAlign || "center";
      ctx.textBaseline = "middle";
      ctx.fillText(txt.text, 0, 0, lw);
    }

    ctx.restore();
  }

  return {
    dataUrl: canvas.toDataURL("image/png"),
    widthPx,
    heightPx,
    dpi: spec.defaultDpi,
    printableWidthMm: spec.printableWidthMm,
    printableHeightMm: spec.printableHeightMm,
  };
}
