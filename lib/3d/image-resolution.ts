/**
 * CALVIN AATAMAKER — High-Resolution Image & Pre-Flight Resolution Inspection Utility
 * 
 * Provides:
 * 1. Physical millimeter-to-pixel calculations at specified DPI:
 *    pixels = (dimension_mm / 25.4) * DPI
 * 2. Pre-flight effective-DPI inspection for customer-uploaded photographs based on:
 *    - Source image pixel dimensions (sourceWidthPx, sourceHeightPx).
 *    - Applied normalized crop rectangle (x, y, width, height).
 *    - Displayed physical surface dimensions (mm) and layer bounds.
 * 3. Accurate quality ratings and warnings for low-resolution assets without false upscaling claims.
 * 4. Memory and canvas allocation safety checks for mobile and constrained environments.
 */

import type { CanvasLayer, PhotoLayer } from "@/types/3d-model";

/**
 * Standard commercial printing DPI benchmark.
 */
export const TARGET_MANUFACTURING_DPI = 300;

/**
 * Default demonstration surface physical dimensions in millimeters (380 × 620 mm).
 */
export const DEFAULT_SURFACE_WIDTH_MM = 380;
export const DEFAULT_SURFACE_HEIGHT_MM = 620;

export interface PrintDimensionsResult {
  width: number;
  height: number;
  dpi: number;
  surfaceWidthMm: number;
  surfaceHeightMm: number;
  aspectRatio: number;
  totalMegapixels: number;
}

/**
 * Computes exact pixel dimensions for a given physical surface and DPI.
 * Formula: pixels = Math.round((dimension_mm / 25.4) * DPI)
 */
export function computePrintDimensions(params: {
  surfaceWidthMm?: number;
  surfaceHeightMm?: number;
  dpi?: number;
}): PrintDimensionsResult {
  const surfaceWidthMm =
    params.surfaceWidthMm && params.surfaceWidthMm > 0
      ? params.surfaceWidthMm
      : DEFAULT_SURFACE_WIDTH_MM;
  const surfaceHeightMm =
    params.surfaceHeightMm && params.surfaceHeightMm > 0
      ? params.surfaceHeightMm
      : DEFAULT_SURFACE_HEIGHT_MM;
  const dpi = params.dpi && params.dpi > 0 ? params.dpi : TARGET_MANUFACTURING_DPI;

  const width = Math.round((surfaceWidthMm / 25.4) * dpi);
  const height = Math.round((surfaceHeightMm / 25.4) * dpi);
  const aspectRatio = width / height;
  const totalMegapixels = Number(((width * height) / 1_000_000).toFixed(2));

  return {
    width,
    height,
    dpi,
    surfaceWidthMm,
    surfaceHeightMm,
    aspectRatio,
    totalMegapixels,
  };
}

export type DpiQualityRating = "optimal" | "acceptable" | "insufficient";

export interface PhotoDpiInspectionResult {
  layerId: string;
  layerName: string;
  sourceDimensionsPx: {
    width: number;
    height: number;
  };
  cropRatio: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  utilizedPixels: {
    width: number;
    height: number;
  };
  displayedPhysicalMm: {
    width: number;
    height: number;
  };
  displayedPhysicalInches: {
    width: number;
    height: number;
  };
  effectiveDpi: {
    horizontal: number;
    vertical: number;
    minimum: number;
  };
  rating: DpiQualityRating;
  warning?: string;
  isCropped: boolean;
  rotationDeg?: number;
  isPartiallyOutside?: boolean;
  isAnamorphic?: boolean;
  aspectRatioSource?: number;
  aspectRatioDisplayed?: number;
}

export interface DesignPreflightReport {
  surfaceDimensionsMm: {
    width: number;
    height: number;
  };
  targetPrintDpi: number;
  targetPrintPixels: {
    width: number;
    height: number;
  };
  totalPhotoLayers: number;
  photoInspections: PhotoDpiInspectionResult[];
  hasWarnings: boolean;
  warnings: string[];
  lowestEffectiveDpi: number | null;
  overallRating: DpiQualityRating;
  summary: string;
}

/**
 * Inspects a single photo layer to determine its true effective DPI on the printed surface.
 */
export function inspectPhotoLayerResolution(
  layer: PhotoLayer,
  surfaceWidthMm = DEFAULT_SURFACE_WIDTH_MM,
  surfaceHeightMm = DEFAULT_SURFACE_HEIGHT_MM,
  targetPrintDpi = TARGET_MANUFACTURING_DPI
): PhotoDpiInspectionResult {
  // Allow layers to exceed 1.0 (enlarged layers spanning beyond door boundary)
  // Lower bound prevents division by zero.
  const layerWidthNorm = Math.max(0.001, layer.width);
  const layerHeightNorm = Math.max(0.001, layer.height);

  const dispWidthMm = layerWidthNorm * surfaceWidthMm;
  const dispHeightMm = layerHeightNorm * surfaceHeightMm;
  const dispWidthInches = dispWidthMm / 25.4;
  const dispHeightInches = dispHeightMm / 25.4;

  const srcW = Math.max(1, layer.sourceWidthPx || 1024);
  const srcH = Math.max(1, layer.sourceHeightPx || 1024);

  const crop = layer.crop || { x: 0, y: 0, width: 1, height: 1 };
  const cropW = Math.max(0.01, Math.min(1, crop.width));
  const cropH = Math.max(0.01, Math.min(1, crop.height));
  const isCropped = cropW < 0.999 || cropH < 0.999;

  const usedPixelsW = Math.round(srcW * cropW);
  const usedPixelsH = Math.round(srcH * cropH);

  const dpiH = Math.round(usedPixelsW / dispWidthInches);
  const dpiV = Math.round(usedPixelsH / dispHeightInches);
  const minDpi = Math.min(dpiH, dpiV);

  // Rotation and boundary analysis
  const rotationDeg = layer.rotationDeg || 0;
  const isPartiallyOutside =
    layer.x < 0 ||
    layer.y < 0 ||
    layer.x + layerWidthNorm > 1 ||
    layer.y + layerHeightNorm > 1;

  // Aspect ratio distortion analysis
  const sourceAR = usedPixelsW / usedPixelsH;
  const displayedAR = dispWidthMm / dispHeightMm;
  const isAnamorphic = Math.abs(sourceAR - displayedAR) / sourceAR > 0.05;

  let rating: DpiQualityRating = "optimal";
  let warning: string | undefined;

  if (minDpi < 150) {
    rating = "insufficient";
    warning = `Photo "${layer.name}" has an effective resolution of ${minDpi} DPI at its current physical size (${dispWidthMm.toFixed(0)} × ${dispHeightMm.toFixed(0)} mm). Printing at this resolution may cause visible pixelation or softness. Note: Digital upscaling does not restore lost optical detail.`;
  } else if (minDpi < targetPrintDpi) {
    rating = "acceptable";
    warning = `Photo "${layer.name}" has an effective resolution of ${minDpi} DPI. While acceptable for viewing at a typical domestic distance, it is below the ${targetPrintDpi} DPI target and may show mild softening on close examination.`;
  }

  return {
    layerId: layer.id,
    layerName: layer.name,
    sourceDimensionsPx: { width: srcW, height: srcH },
    cropRatio: { x: crop.x, y: crop.y, width: cropW, height: cropH },
    utilizedPixels: { width: usedPixelsW, height: usedPixelsH },
    displayedPhysicalMm: {
      width: Number(dispWidthMm.toFixed(1)),
      height: Number(dispHeightMm.toFixed(1)),
    },
    displayedPhysicalInches: {
      width: Number(dispWidthInches.toFixed(2)),
      height: Number(dispHeightInches.toFixed(2)),
    },
    effectiveDpi: {
      horizontal: dpiH,
      vertical: dpiV,
      minimum: minDpi,
    },
    rating,
    warning,
    isCropped,
    rotationDeg,
    isPartiallyOutside,
    isAnamorphic,
    aspectRatioSource: Number(sourceAR.toFixed(3)),
    aspectRatioDisplayed: Number(displayedAR.toFixed(3)),
  };
}

/**
 * Conducts a comprehensive pre-flight resolution audit across all layers of a customized design.
 */
export function inspectDesignPreflight(
  layers: CanvasLayer[],
  surfaceWidthMm = DEFAULT_SURFACE_WIDTH_MM,
  surfaceHeightMm = DEFAULT_SURFACE_HEIGHT_MM,
  targetPrintDpi = TARGET_MANUFACTURING_DPI
): DesignPreflightReport {
  const printDims = computePrintDimensions({
    surfaceWidthMm,
    surfaceHeightMm,
    dpi: targetPrintDpi,
  });

  const photoLayers = layers.filter(
    (l) => l.visible && l.type === "photo"
  ) as PhotoLayer[];

  const inspections: PhotoDpiInspectionResult[] = photoLayers.map((pl) =>
    inspectPhotoLayerResolution(pl, surfaceWidthMm, surfaceHeightMm, targetPrintDpi)
  );

  const warnings: string[] = [];
  let lowestDpi: number | null = null;
  let overallRating: DpiQualityRating = "optimal";

  for (const ins of inspections) {
    if (ins.warning) {
      warnings.push(ins.warning);
    }
    if (lowestDpi === null || ins.effectiveDpi.minimum < lowestDpi) {
      lowestDpi = ins.effectiveDpi.minimum;
    }
    if (ins.rating === "insufficient") {
      overallRating = "insufficient";
    } else if (ins.rating === "acceptable" && overallRating !== "insufficient") {
      overallRating = "acceptable";
    }
  }

  let summary = "All design photographic assets meet optimal 300 DPI commercial print specifications.";
  if (photoLayers.length === 0) {
    summary = "No photographic layers in design. Typography and brand vectors are fully resolution-independent.";
  } else if (overallRating === "insufficient") {
    summary = `Resolution Warning: ${warnings.length} photo layer(s) fall below 150 DPI threshold. Review before factory proofing.`;
  } else if (overallRating === "acceptable") {
    summary = `Acceptable Resolution: Photo layers range from ${lowestDpi} to ${targetPrintDpi} DPI. Suitable for standard viewing distance.`;
  }

  return {
    surfaceDimensionsMm: {
      width: surfaceWidthMm,
      height: surfaceHeightMm,
    },
    targetPrintDpi,
    targetPrintPixels: {
      width: printDims.width,
      height: printDims.height,
    },
    totalPhotoLayers: photoLayers.length,
    photoInspections: inspections,
    hasWarnings: warnings.length > 0,
    warnings,
    lowestEffectiveDpi: lowestDpi,
    overallRating,
    summary,
  };
}

/**
 * Memory safety validator for high-resolution canvas allocation.
 * Detects whether the current device/runtime can safely allocate a 32+ Megapixel canvas.
 */
export function canSafelyAllocateHighResCanvas(
  targetWidth: number,
  targetHeight: number
): { isSafe: boolean; estimatedMemoryMb: number; reason?: string } {
  const pixels = targetWidth * targetHeight;
  const estimatedMemoryMb = Math.round((pixels * 4) / (1024 * 1024));

  // Node.js or SSR environment
  if (typeof window === "undefined") {
    return { isSafe: true, estimatedMemoryMb };
  }

  // Detect mobile environment
  const userAgent = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const isMobile =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent) ||
    (typeof window !== "undefined" && window.innerWidth < 768);

  // Mobile WebKit / Safari has strict per-canvas memory boundaries (~224 MB max canvas pool)
  // Allocation of >16 Megapixels (~64 MB) on mobile devices risks instant tab crash.
  if (isMobile && pixels > 16_000_000) {
    return {
      isSafe: false,
      estimatedMemoryMb,
      reason: `High-resolution canvas allocation (${targetWidth} × ${targetHeight} px, ~${estimatedMemoryMb} MB) is restricted on mobile devices to prevent browser memory exhaustion. Please perform high-resolution proofing on a desktop workstation.`,
    };
  }

  return { isSafe: true, estimatedMemoryMb };
}
