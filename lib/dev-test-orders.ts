export interface DevTestOrderItem {
  id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  sku: string | null;
  variant_name: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  customisation_details: Record<string, unknown> | null;
}

export interface DevTestOrder {
  id: string;
  order_number: string;
  customer_name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  total_amount: number;
  currency: string;
  order_status: string;
  payment_status: string;
  payment_provider: string | null;
  created_at: string;
  isTestOrder: true;
  order_items: DevTestOrderItem[];
}

const STORAGE_KEY = "calvin-dev-test-orders";

export function readDevTestOrders(): DevTestOrder[] {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DevTestOrder[]) : [];
  } catch {
    return [];
  }
}

export function saveDevTestOrder(order: DevTestOrder): void {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") {
    return;
  }
  try {
    const existing = readDevTestOrders();
    const next = [order, ...existing.filter((o) => o.id !== order.id)].slice(0, 50);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}
