/**
 * CALVIN AATAMAKER — Canonical Flat Artwork Renderer (DPI-Aware)
 * 
 * Generates high-resolution 2D flat artwork PNGs representing the full
 * unrolled printable front door panel (380 mm × 620 mm or custom surface) with:
 * - Selected cabinet finish background
 * - Customer photo layers (with high-precision normalized crop, scale, rotation, opacity)
 * - Custom text inscriptions (with exact font, size, weight, color, alignment)
 * - Protected official CALVIN brand logo plate at upper center
 * - Engineering proof or prototype specification watermark footer
 * 
 * Supports both:
 * 1. Screen preview rendering at standard 1024 × 1670 resolution (~68.4 DPI).
 * 2. High-resolution proofing export at specified DPI (e.g. 300 DPI -> 4488 × 7323 px).
 * 
 * Formula: pixels = Math.round((dimension_mm / 25.4) * DPI)
 */

import type { CanvasLayer, PhotoLayer, TextLayer } from "@/types/3d-model";
import {
  computePrintDimensions,
  DEFAULT_SURFACE_WIDTH_MM,
  DEFAULT_SURFACE_HEIGHT_MM,
  canSafelyAllocateHighResCanvas,
  inspectDesignPreflight,
  inspectPhotoLayerResolution,
  TARGET_MANUFACTURING_DPI,
} from "./image-resolution";

export {
  computePrintDimensions,
  inspectDesignPreflight,
  inspectPhotoLayerResolution,
  canSafelyAllocateHighResCanvas,
  TARGET_MANUFACTURING_DPI,
};

function resolveCustomizationAssetUrl(pathOrUrl?: string | null): string {
  if (!pathOrUrl || typeof pathOrUrl !== "string") return "";
  const trimmed = pathOrUrl.trim();
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:") || trimmed.startsWith("/")) {
    return trimmed;
  }
  const match = trimmed.match(/\/customer-customizations\/([^?#]+)/);
  const path = match ? decodeURIComponent(match[1]) : trimmed;
  return `/api/customizations/upload?path=${encodeURIComponent(path)}`;
}

export const CANONICAL_ARTWORK_WIDTH = 1024;
export const CANONICAL_ARTWORK_HEIGHT = 1670; // 380mm x 620mm aspect ratio

export interface CanvasLike {
  getContext: (contextId: "2d") => CanvasRenderingContext2D | null;
  toDataURL: (type?: string) => string;
  toBlob?: (callback: (blob: Blob | null) => void, type?: string) => void;
  convertToBlob?: (options?: { type?: string }) => Promise<Blob>;
  width: number;
  height: number;
}

export interface RenderArtworkOptions {
  width?: number;
  height?: number;
  dpi?: number;
  surfaceWidthMm?: number;
  surfaceHeightMm?: number;
  safeMarginsMm?: {
    top: number;
    bottom: number;
    left: number;
    right: number;
    bleed?: number;
  };
  finish?: string;
  includeBranding?: boolean;
  includeBrandPlate?: boolean;
  watermark?: string;
  exportType?: "screen_preview" | "engineering_proof" | "transparent_artwork_proof";
  allowHighResOnMobile?: boolean;
  imageElementGetter?: (url: string) => HTMLImageElement | null | undefined;
  canvasFactory?: (width: number, height: number) => CanvasLike;
}

/**
 * Maps selected panel finish code to a high-end background gradient.
 */
function getPanelFinishColors(finishCode?: string): [string, string] {
  switch (finishCode) {
    case "brushed_silver":
      return ["#2D3139", "#202227"];
    case "champagne_gold":
      return ["#2C261F", "#1D1914"];
    case "rose_copper":
      return ["#2C1F1F", "#1B1313"];
    case "matte_black":
    default:
      return ["#1D1D22", "#131317"];
  }
}

interface InternalRenderResult {
  canvas: CanvasLike;
  cleanup: () => void;
}

/**
 * Internal rendering engine that sets up the canvas, preloads assets and fonts,
 * paints the background, layers, brand logo, and mandatory watermarks.
 * 
 * Returns the populated CanvasLike instance with a mandatory cleanup hook
 * that zeroes out the buffer dimensions to avoid GPU/RAM retention.
 */
async function renderCanonicalArtworkInternal(
  layers: CanvasLayer[],
  options: RenderArtworkOptions = {}
): Promise<InternalRenderResult | null> {
  const surfaceWidthMm =
    options.surfaceWidthMm && options.surfaceWidthMm > 0
      ? options.surfaceWidthMm
      : DEFAULT_SURFACE_WIDTH_MM;
  const surfaceHeightMm =
    options.surfaceHeightMm && options.surfaceHeightMm > 0
      ? options.surfaceHeightMm
      : DEFAULT_SURFACE_HEIGHT_MM;

  // 1. Resolve output dimensions and DPI
  let width: number;
  let height: number;
  let effectiveDpi: number;

  if (options.dpi && options.dpi > 0) {
    const computed = computePrintDimensions({
      surfaceWidthMm,
      surfaceHeightMm,
      dpi: options.dpi,
    });
    width = computed.width;
    height = computed.height;
    effectiveDpi = options.dpi;
  } else if (options.width && options.height) {
    width = options.width;
    height = options.height;
    effectiveDpi = Math.round(width / (surfaceWidthMm / 25.4));
  } else {
    width = CANONICAL_ARTWORK_WIDTH;
    height = CANONICAL_ARTWORK_HEIGHT;
    effectiveDpi = Math.round(width / (surfaceWidthMm / 25.4));
  }

  // 2. Memory & mobile safety check
  const memoryCheck = canSafelyAllocateHighResCanvas(width, height);
  if (!memoryCheck.isSafe && !options.allowHighResOnMobile) {
    console.warn("Blocked unsafe canvas allocation on mobile device:", memoryCheck.reason);
    return null;
  }

  // 3. Canvas instance allocation
  let canvas: CanvasLike | null = null;

  try {
    if (options.canvasFactory) {
      canvas = options.canvasFactory(width, height);
    } else if (typeof document !== "undefined") {
      const el = document.createElement("canvas");
      el.width = width;
      el.height = height;
      canvas = el;
    } else if (typeof OffscreenCanvas !== "undefined") {
      canvas = new OffscreenCanvas(width, height) as unknown as CanvasLike;
    }
  } catch (allocErr) {
    console.error("Failed to allocate canvas:", allocErr);
    return null;
  }

  if (!canvas) {
    return null;
  }

  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d");
  } catch (ctxErr) {
    console.error("Failed to acquire 2D canvas context:", ctxErr);
    return null;
  }

  if (!ctx) return null;

  const loadedImages = new Map<string, HTMLImageElement>();
  const cleanup = () => {
    if (canvas && typeof canvas === "object") {
      try {
        canvas.width = 0;
        canvas.height = 0;
      } catch {}
    }
    loadedImages.clear();
  };

  try {
    const finish = options.finish || "matte_black";
    const includeBranding = options.includeBranding !== false;
    const isTransparent = options.exportType === "transparent_artwork_proof";
    const isEngineeringProof =
      isTransparent ||
      options.exportType === "engineering_proof" ||
      (options.dpi && options.dpi >= 150);

    const defaultWatermark = isTransparent
      ? `CALVIN AATAMAKER • ENGINEERING PROOF — NOT APPROVED FOR MANUFACTURING (${surfaceWidthMm} × ${surfaceHeightMm} mm • ${effectiveDpi} DPI • TRANSPARENT ARTWORK)`
      : isEngineeringProof
      ? `CALVIN AATAMAKER • ENGINEERING PROOF — NOT APPROVED FOR MANUFACTURING (${surfaceWidthMm} × ${surfaceHeightMm} mm • ${effectiveDpi} DPI)`
      : `CALVIN AATAMAKER • PROTOTYPE SPECIFICATION (${surfaceWidthMm} × ${surfaceHeightMm} mm)`;
    const watermark = options.watermark || defaultWatermark;

    // Relative scaling factors anchored to the baseline canonical screen dimensions
    const scaleX = width / CANONICAL_ARTWORK_WIDTH;
    const scaleY = height / CANONICAL_ARTWORK_HEIGHT;

    // 4. Panel Background Finish (Omitted for transparent artwork proof)
    if (!isTransparent) {
      const [cTop, cBottom] = getPanelFinishColors(finish);
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, cTop);
      grad.addColorStop(1, cBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    // 5. Subtle Outer Bevel Stroke (Omitted for transparent artwork proof)
    if (!isTransparent) {
      const outerStrokeWidth = Math.max(2, Math.round(6 * scaleX));
      ctx.strokeStyle = "#2E2E38";
      ctx.lineWidth = outerStrokeWidth;
      ctx.strokeRect(
        Math.round(outerStrokeWidth / 2),
        Math.round(outerStrokeWidth / 2),
        width - outerStrokeWidth,
        height - outerStrokeWidth
      );
    }

    // 6. Safe Margin Guideline (Omitted for transparent artwork proof)
    if (!isTransparent) {
      const marginStrokeWidth = Math.max(1, Math.round(2 * scaleX));
      ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
      ctx.lineWidth = marginStrokeWidth;

      if (options.safeMarginsMm) {
        const sm = options.safeMarginsMm;
        const mx1 = Math.round((sm.left / surfaceWidthMm) * width);
        const my1 = Math.round((sm.top / surfaceHeightMm) * height);
        const mx2 = Math.round((1 - sm.right / surfaceWidthMm) * width);
        const my2 = Math.round((1 - sm.bottom / surfaceHeightMm) * height);
        ctx.strokeRect(mx1, my1, mx2 - mx1, my2 - my1);
      } else {
        // 30px margin in baseline 1024x1670 coordinate space, scaled proportionally
        const marginX = Math.round(30 * scaleX);
        const marginY = Math.round(30 * scaleY);
        ctx.strokeRect(marginX, marginY, width - marginX * 2, height - marginY * 2);
      }
    }

    // 7. Preload Fonts & Photo Layers' Images & Official Logo Emblem
    const photoLayers = layers.filter((l) => l.visible && l.type === "photo") as PhotoLayer[];
    const textLayers = layers.filter((l) => l.visible && l.type === "text") as TextLayer[];

    // Ensure custom web fonts are loaded in browser environment before drawing glyphs
    if (typeof document !== "undefined" && document.fonts) {
      try {
        await document.fonts.ready;
        if (typeof document.fonts.load === "function") {
          await Promise.all(
            textLayers.map(async (tl) => {
              const family = tl.fontFamily || "Cinzel, serif";
              const weight = tl.fontWeight === "bold" ? "bold" : "normal";
              try {
                await document.fonts.load(`${weight} 32px ${family}`);
              } catch {}
            })
          );
        }
      } catch {}
    }

    const logoAssetPath = "/images/calvin-aatamaker-logo.png";
    const assetsToPreload: string[] = [];

    photoLayers.forEach((pl) => {
      const rawTarget = pl.storagePath || pl.imageUrl;
      if (rawTarget) {
        const effectiveUrl = resolveCustomizationAssetUrl(rawTarget) || pl.imageUrl;
        if (effectiveUrl && !assetsToPreload.includes(effectiveUrl)) {
          assetsToPreload.push(effectiveUrl);
        }
      }
    });

    if (includeBranding && typeof document !== "undefined") {
      assetsToPreload.push(logoAssetPath);
    }

    if (typeof document !== "undefined") {
      await Promise.all(
        assetsToPreload.map(async (effectiveUrl) => {
          if (options.imageElementGetter) {
            const fromGetter = options.imageElementGetter(effectiveUrl);
            if (fromGetter && fromGetter.complete && fromGetter.naturalWidth > 0) {
              loadedImages.set(effectiveUrl, fromGetter);
              return;
            }
          }

          // Check DOM cache
          const domImg = document.querySelector(
            `img[src="${effectiveUrl}"], img[src*="${effectiveUrl.split("/").pop()}"]`
          ) as HTMLImageElement | null;
          if (domImg && domImg.complete && domImg.naturalWidth > 0) {
            loadedImages.set(effectiveUrl, domImg);
            return;
          }

          // Load dynamically
          await new Promise<void>((resolve) => {
            const img = new Image();
            if (!effectiveUrl.startsWith("data:") && !effectiveUrl.startsWith("blob:")) {
              img.crossOrigin = "anonymous";
            }
            img.onload = () => {
              loadedImages.set(effectiveUrl, img);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = effectiveUrl;
          });
        })
      );
    }

    // 8. Render Layers in zIndex Order
    const sortedLayers = [...layers]
      .filter((l) => l.visible)
      .sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));

    for (const layer of sortedLayers) {
      ctx.save();
      ctx.globalAlpha = layer.opacity ?? 1.0;

      const lx = layer.x * width;
      const ly = layer.y * height;
      const lw = layer.width * width;
      const lh = layer.height * height;

      const cx = lx + lw / 2;
      const cy = ly + lh / 2;

      ctx.translate(cx, cy);
      if (layer.rotationDeg) {
        ctx.rotate((layer.rotationDeg * Math.PI) / 180);
      }

      if (layer.type === "photo") {
        const photo = layer as PhotoLayer;
        const effectiveUrl =
          resolveCustomizationAssetUrl(photo.storagePath || photo.imageUrl) || photo.imageUrl;
        const img = loadedImages.get(effectiveUrl) || loadedImages.get(photo.imageUrl);

        if (img && img.complete && img.naturalWidth > 0) {
          if (photo.crop) {
            const sx = Math.max(0, photo.crop.x * img.naturalWidth);
            const sy = Math.max(0, photo.crop.y * img.naturalHeight);
            const sw = Math.min(img.naturalWidth - sx, photo.crop.width * img.naturalWidth);
            const sh = Math.min(img.naturalHeight - sy, photo.crop.height * img.naturalHeight);
            ctx.drawImage(img, sx, sy, sw, sh, -lw / 2, -lh / 2, lw, lh);
          } else {
            ctx.drawImage(img, -lw / 2, -lh / 2, lw, lh);
          }
        } else {
          // High quality framed fallback placeholder
          ctx.fillStyle = "#2D3748";
          ctx.fillRect(-lw / 2, -lh / 2, lw, lh);
          ctx.strokeStyle = "#D97706";
          ctx.lineWidth = Math.max(1, Math.round(3 * scaleX));
          ctx.strokeRect(-lw / 2, -lh / 2, lw, lh);
          ctx.fillStyle = "#F7FAFC";
          const placeholderFontSize = Math.max(14, Math.round(24 * scaleX));
          ctx.font = `bold ${placeholderFontSize}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("📷 Bespoke Photograph", 0, 0);
        }
      } else if (layer.type === "text") {
        const textL = layer as TextLayer;
        // Typography scaling: strictly proportional to height, preserving relative visual coverage
        // Note: fontSizePt is an internal proportional scale index (~4.0% surface height at value 28),
        // NOT true physical typographic points (1/72 inch).
        const minFontSize = Math.max(12, Math.round(16 * scaleY));
        const scaledFontSize = Math.max(
          minFontSize,
          Math.round((textL.fontSizePt || 28) * (height / 700))
        );
        const fontWeight = textL.fontWeight === "bold" ? "bold" : "normal";
        const isItalic =
          (textL as unknown as { isItalic?: boolean; fontStyle?: string }).isItalic ||
          (textL as unknown as { fontStyle?: string }).fontStyle === "italic";
        const fontStylePrefix = isItalic ? "italic " : "";
        const fontFamily = textL.fontFamily || "Cinzel, serif";

        ctx.font = `${fontStylePrefix}${fontWeight} ${scaledFontSize}px ${fontFamily}`;
        ctx.fillStyle =
          textL.fillColorHex ||
          ((textL as unknown as Record<string, unknown>).color as string) ||
          "#FFFFFF";

        const align = (textL.textAlign || "center").toLowerCase() as "left" | "center" | "right";
        ctx.textAlign = align;
        ctx.textBaseline = "middle";

        // Optional letter-spacing support
        const letterSpacing = (textL as unknown as { letterSpacing?: string | number }).letterSpacing;
        if (letterSpacing && "letterSpacing" in ctx) {
          try {
            (ctx as unknown as { letterSpacing: string }).letterSpacing =
              typeof letterSpacing === "number" ? `${letterSpacing * scaleX}px` : String(letterSpacing);
          } catch {}
        }

        // Multiline text & line height handling
        const rawText = String(textL.text || "");
        const lines = rawText.split("\n");
        const lineHeight = Math.round(scaledFontSize * 1.25);
        const totalBlockHeight = (lines.length - 1) * lineHeight;
        const startY = -totalBlockHeight / 2;

        let drawX = 0;
        if (align === "left") {
          drawX = -lw / 2;
        } else if (align === "right") {
          drawX = lw / 2;
        }

        for (let i = 0; i < lines.length; i++) {
          ctx.fillText(lines[i], drawX, startY + i * lineHeight);
        }
      }

      ctx.restore();
    }

    // 9. Protected CALVIN Brand Logo at Upper Center
    if (includeBranding) {
      // Exact physical dimensions: 120 mm width x 30 mm height on 380 mm x 620 mm door
      const badgeW = width * (120 / surfaceWidthMm);
      const badgeH = badgeW * (30 / 120);
      const badgeX = (width - badgeW) / 2;

      // Preserve 32px baseline on 1024x1670 screen preview; scale proportionally at high DPI
      const badgeY =
        width === CANONICAL_ARTWORK_WIDTH && height === CANONICAL_ARTWORK_HEIGHT
          ? 32
          : Math.round(32 * scaleY);

      const badgeRadius = Math.max(4, Math.round(8 * scaleX));
      const badgeBorderWidth = Math.max(1, Math.round(2.5 * scaleX));
      const badgePadding = Math.round(10 * scaleX);

      // Distinguish platform decoration from printable artwork:
      // The solid dark badge plate and amber border are platform housing elements.
      // In transparent artwork proof, omit the dark plate and border so the logo emblem
      // is rendered directly on transparency.
      const shouldDrawMountingPlate = options.includeBrandPlate ?? !isTransparent;

      ctx.save();
      if (shouldDrawMountingPlate) {
        ctx.fillStyle = "rgba(18, 18, 22, 0.95)";
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(badgeX, badgeY, badgeW, badgeH, badgeRadius);
        } else {
          ctx.rect(badgeX, badgeY, badgeW, badgeH);
        }
        ctx.fill();

        ctx.strokeStyle = "#D97706";
        ctx.lineWidth = badgeBorderWidth;
        ctx.stroke();
      }

      // Render official logo asset if loaded
      const loadedLogo =
        loadedImages.get(logoAssetPath) ||
        (typeof document !== "undefined"
          ? (document.querySelector(`img[src*="calvin-aatamaker-logo.png"]`) as HTMLImageElement | null)
          : null);

      if (loadedLogo && loadedLogo.complete && loadedLogo.naturalWidth > 0) {
        ctx.drawImage(
          loadedLogo,
          badgeX + badgePadding,
          badgeY + badgePadding / 2,
          badgeW - badgePadding * 2,
          badgeH - badgePadding
        );
      } else {
        ctx.fillStyle = "#F59E0B";
        const fallbackLogoFontSize = Math.max(18, Math.round(34 * scaleX));
        ctx.font = `bold ${fallbackLogoFontSize}px 'Cinzel', serif, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("CALVIN", badgeX + badgeW / 2, badgeY + badgeH / 2);
      }
      ctx.restore();
    }

    // 10. Specification Footer Note & Mandatory Safety Watermark
    if (watermark) {
      ctx.save();
      ctx.fillStyle = isEngineeringProof ? "rgba(245, 158, 11, 0.75)" : "rgba(255, 255, 255, 0.35)";
      const watermarkFontSize = Math.max(10, Math.round(16 * scaleY));
      const watermarkOffset = Math.round(16 * scaleY);
      ctx.font = `600 ${watermarkFontSize}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(watermark, width / 2, height - watermarkOffset);
      ctx.restore();
    }

    return { canvas, cleanup };
  } catch (renderErr) {
    console.error("Error during canonical artwork rendering:", renderErr);
    cleanup();
    return null;
  }
}

/**
 * Synchronously or asynchronously renders the canonical flat artwork to a canvas
 * and returns its base64 data URL (image/png).
 * 
 * Guarantees immediate cleanup of underlying canvas backing-store memory.
 */
export async function renderCanonicalFlatArtworkDataUrl(
  layers: CanvasLayer[],
  options: RenderArtworkOptions = {}
): Promise<string> {
  const rendered = await renderCanonicalArtworkInternal(layers, options);
  if (!rendered) return "";
  try {
    return rendered.canvas.toDataURL("image/png");
  } catch (exportErr) {
    console.error("Canvas toDataURL export error (e.g. buffer exceeded):", exportErr);
    return "";
  } finally {
    rendered.cleanup();
  }
}

/**
 * Renders the canonical flat artwork directly to a Blob (image/png).
 * 
 * Recommended for high-resolution 300 DPI proofing to avoid allocating
 * massive (30-40 MB) Base64 strings in memory.
 * 
 * Guarantees immediate cleanup of canvas backing-store memory upon completion.
 */
export async function renderCanonicalFlatArtworkBlob(
  layers: CanvasLayer[],
  options: RenderArtworkOptions = {}
): Promise<Blob | null> {
  const rendered = await renderCanonicalArtworkInternal(layers, options);
  if (!rendered) return null;
  try {
    const { canvas } = rendered;
    if ("toBlob" in canvas && typeof canvas.toBlob === "function") {
      return await new Promise<Blob | null>((resolve) => {
        canvas.toBlob!((blob) => resolve(blob), "image/png");
      });
    } else if ("convertToBlob" in canvas && typeof canvas.convertToBlob === "function") {
      return await canvas.convertToBlob({ type: "image/png" });
    } else {
      // Fallback for custom canvas mock without native toBlob
      const dataUrl = canvas.toDataURL("image/png");
      if (!dataUrl) return null;
      const binStr = atob(dataUrl.split(",")[1]);
      const len = binStr.length;
      const arr = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        arr[i] = binStr.charCodeAt(i);
      }
      return new Blob([arr], { type: "image/png" });
    }
  } catch (blobErr) {
    console.error("Canvas toBlob export error:", blobErr);
    return null;
  } finally {
    rendered.cleanup();
  }
}
