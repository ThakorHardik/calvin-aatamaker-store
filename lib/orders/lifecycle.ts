export const CANONICAL_ORDER_STATUSES = [
  "order_placed",
  "confirmed",
  "artwork_review",
  "in_production",
  "ready_for_dispatch",
  "dispatched",
  "delivered",
  "cancelled",
] as const;

export type CanonicalOrderStatus = (typeof CANONICAL_ORDER_STATUSES)[number];

export type LegacyOrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type AnyOrderStatus = CanonicalOrderStatus | LegacyOrderStatus;

export function normalizeOrderStatus(status: string | null | undefined): CanonicalOrderStatus {
  const s = (status || "").toLowerCase().trim();
  switch (s) {
    case "pending":
    case "order_placed":
      return "order_placed";
    case "confirmed":
      return "confirmed";
    case "artwork_review":
      return "artwork_review";
    case "processing":
    case "in_production":
      return "in_production";
    case "ready_for_dispatch":
      return "ready_for_dispatch";
    case "shipped":
    case "dispatched":
      return "dispatched";
    case "delivered":
      return "delivered";
    case "cancelled":
      return "cancelled";
    default:
      return "order_placed";
  }
}

export const ORDER_STATUS_LABELS: Record<CanonicalOrderStatus, string> = {
  order_placed: "Order Placed",
  confirmed: "Confirmed",
  artwork_review: "Artwork Review",
  in_production: "In Production",
  ready_for_dispatch: "Ready for Dispatch",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const ORDER_STATUS_STYLES: Record<CanonicalOrderStatus, string> = {
  order_placed: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-blue-50 text-blue-800 border-blue-200",
  artwork_review: "bg-purple-50 text-purple-800 border-purple-200",
  in_production: "bg-indigo-50 text-indigo-800 border-indigo-200",
  ready_for_dispatch: "bg-teal-50 text-teal-800 border-teal-200",
  dispatched: "bg-cyan-50 text-cyan-800 border-cyan-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

export function getAllowedNextStatuses(
  current: string | null | undefined,
  hasCustomizedItems: boolean
): CanonicalOrderStatus[] {
  const norm = normalizeOrderStatus(current);
  switch (norm) {
    case "order_placed":
      return ["confirmed", "cancelled"];
    case "confirmed":
      return hasCustomizedItems
        ? ["artwork_review", "in_production", "cancelled"]
        : ["in_production", "ready_for_dispatch", "cancelled"];
    case "artwork_review":
      return ["in_production", "cancelled"];
    case "in_production":
      return ["ready_for_dispatch", "cancelled"];
    case "ready_for_dispatch":
      return ["dispatched", "cancelled"];
    case "dispatched":
      return ["delivered", "cancelled"];
    case "delivered":
      return [];
    case "cancelled":
      return [];
  }
}

export function getProgressStages(hasCustomizedItems: boolean): CanonicalOrderStatus[] {
  if (hasCustomizedItems) {
    return [
      "order_placed",
      "confirmed",
      "artwork_review",
      "in_production",
      "ready_for_dispatch",
      "dispatched",
      "delivered",
    ];
  }
  return [
    "order_placed",
    "confirmed",
    "in_production",
    "ready_for_dispatch",
    "dispatched",
    "delivered",
  ];
}

export function isItemCustomized(customisationDetails: unknown): boolean {
  if (!customisationDetails || typeof customisationDetails !== "object") {
    return false;
  }
  const details = customisationDetails as Record<string, unknown>;
  if (Array.isArray(details.layers) && details.layers.length > 0) return true;
  if (details._snapshot && typeof details._snapshot === "object") return true;
  if (
    details.print_artwork_url ||
    details.print_ready_png_url ||
    details.preview_3d_url ||
    details.artwork_url ||
    details.uploaded_image_url
  ) {
    return true;
  }
  return false;
}

export function getOrderType(
  items: Array<{ customisation_details?: unknown }> | null | undefined
): "customized" | "standard" | "mixed" {
  if (!items || items.length === 0) return "standard";
  let customizedCount = 0;
  for (const item of items) {
    if (isItemCustomized(item.customisation_details)) {
      customizedCount++;
    }
  }
  if (customizedCount === 0) return "standard";
  if (customizedCount === items.length) return "customized";
  return "mixed";
}
