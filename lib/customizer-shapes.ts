import type { PhotoFrameKind, SolidShapeKind } from "@/types/3d-model";

export interface SolidShapeOption {
  id: SolidShapeKind;
  label: string;
}

export interface PhotoFrameOption {
  id: PhotoFrameKind;
  label: string;
  /** Default aspect ratio width / height when added to canvas */
  aspectRatio: number;
}

export const SOLID_SHAPE_OPTIONS: SolidShapeOption[] = [
  { id: "square", label: "Square" },
  { id: "rounded_square", label: "Rounded" },
  { id: "circle", label: "Circle" },
  { id: "triangle", label: "Triangle" },
  { id: "diamond", label: "Diamond" },
  { id: "pentagon", label: "Pentagon" },
  { id: "hexagon", label: "Hexagon" },
  { id: "star", label: "Star" },
  { id: "heart", label: "Heart" },
  { id: "arrow", label: "Arrow" },
  { id: "plus", label: "Plus" },
  { id: "oval", label: "Oval" },
];

export const PHOTO_FRAME_OPTIONS: PhotoFrameOption[] = [
  { id: "landscape_rect", label: "Landscape", aspectRatio: 4 / 3 },
  { id: "portrait_rect", label: "Portrait", aspectRatio: 3 / 4 },
  { id: "rounded_rect", label: "Rounded", aspectRatio: 4 / 3 },
  { id: "square", label: "Square", aspectRatio: 1 },
  { id: "circle", label: "Circle", aspectRatio: 1 },
  { id: "triangle", label: "Triangle", aspectRatio: 1 },
  { id: "diamond", label: "Diamond", aspectRatio: 1 },
  { id: "pentagon", label: "Pentagon", aspectRatio: 1 },
  { id: "hexagon", label: "Hexagon", aspectRatio: 1 },
  { id: "star", label: "Star", aspectRatio: 1 },
  { id: "heart", label: "Heart", aspectRatio: 1 },
];

/**
 * Returns an SVG path string in a 0..100 x 0..100 coordinate space
 * for both solid shapes and photo frame clipPaths.
 */
export function getShapeSvgPath(kind: SolidShapeKind | PhotoFrameKind): string {
  switch (kind) {
    case "square":
    case "landscape_rect":
    case "portrait_rect":
      return "M 2 2 H 98 V 98 H 2 Z";
    case "rounded_square":
    case "rounded_rect":
      return "M 16 2 H 84 A 14 14 0 0 1 98 16 V 84 A 14 14 0 0 1 84 98 H 16 A 14 14 0 0 1 2 84 V 16 A 14 14 0 0 1 16 2 Z";
    case "circle":
    case "oval":
      return "M 50 2 A 48 48 0 1 0 50 98 A 48 48 0 1 0 50 2 Z";
    case "triangle":
      return "M 50 4 L 96 94 L 4 94 Z";
    case "diamond":
      return "M 50 2 L 98 50 L 50 98 L 2 50 Z";
    case "pentagon":
      return "M 50 3 L 97 37 L 79 94 L 21 94 L 3 37 Z";
    case "hexagon":
      return "M 50 2 L 93 26 V 74 L 50 98 L 7 74 V 26 Z";
    case "star":
      return "M 50 3 L 62 36 L 97 37 L 69 59 L 79 94 L 50 73 L 21 94 L 31 59 L 3 37 L 38 36 Z";
    case "heart":
      return "M 50 90 C 50 90 6 62 6 32 C 6 16 19 6 33 6 C 42 6 47 11 50 17 C 53 11 58 6 67 6 C 81 6 94 16 94 32 C 94 62 50 90 50 90 Z";
    case "arrow":
      return "M 6 36 H 58 V 16 L 94 50 L 58 84 V 64 H 6 Z";
    case "plus":
      return "M 35 6 H 65 V 35 H 94 V 65 H 65 V 94 H 35 V 65 H 6 V 35 H 35 Z";
    default:
      return "M 2 2 H 98 V 98 H 2 Z";
  }
}
