"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const COMPARE_STORAGE_KEY = "calvin-compare-products";
export const MAX_COMPARE_PRODUCTS = 3;

export type ComparableProductInput = {
  id: string;
  name?: string | null;
  categorySlug?: string | null;
  categoryName?: string | null;
};

export function isEligibleForCompare(product: ComparableProductInput): boolean {
  const catSlug = (product.categorySlug || "").toLowerCase();
  const catName = (product.categoryName || "").toLowerCase();
  if (catSlug.includes("accessor") || catName.includes("accessor")) {
    return false;
  }
  return Boolean(product.id);
}

type ToggleResult = {
  added: boolean;
  limitReached?: boolean;
  ineligible?: boolean;
};

type CompareContextValue = {
  compareIds: string[];
  compareCount: number;
  limitMessage: string | null;
  clearLimitMessage: () => void;
  isInCompare: (productId: string) => boolean;
  toggleCompare: (product: ComparableProductInput) => ToggleResult;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
};

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [limitMessage, setLimitMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(COMPARE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const valid = parsed
            .filter((id): id is string => typeof id === "string" && id.trim().length > 0)
            .slice(0, MAX_COMPARE_PRODUCTS);
          setCompareIds(Array.from(new Set(valid)));
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [compareIds, hydrated]);

  useEffect(() => {
    if (!limitMessage) return;
    const timer = window.setTimeout(() => setLimitMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [limitMessage]);

  const clearLimitMessage = useCallback(() => setLimitMessage(null), []);

  const isInCompare = useCallback(
    (productId: string) => compareIds.includes(productId),
    [compareIds]
  );

  const toggleCompare = useCallback(
    (product: ComparableProductInput): ToggleResult => {
      if (!isEligibleForCompare(product)) {
        setLimitMessage("Only Aatamaker models can be compared.");
        return { added: false, ineligible: true };
      }

      if (compareIds.includes(product.id)) {
        setCompareIds((prev) => prev.filter((id) => id !== product.id));
        setLimitMessage(null);
        return { added: false };
      }

      if (compareIds.length >= MAX_COMPARE_PRODUCTS) {
        setLimitMessage(
          `You can compare up to ${MAX_COMPARE_PRODUCTS} Aatamaker models at a time. Remove one to add another.`
        );
        return { added: false, limitReached: true };
      }

      setCompareIds((prev) =>
        prev.includes(product.id) ? prev : [...prev, product.id]
      );
      setLimitMessage(null);
      return { added: true };
    },
    [compareIds]
  );

  const removeFromCompare = useCallback((productId: string) => {
    setCompareIds((prev) => prev.filter((id) => id !== productId));
    setLimitMessage(null);
  }, []);

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    setLimitMessage(null);
  }, []);

  const value = useMemo<CompareContextValue>(
    () => ({
      compareIds,
      compareCount: compareIds.length,
      limitMessage,
      clearLimitMessage,
      isInCompare,
      toggleCompare,
      removeFromCompare,
      clearCompare,
    }),
    [
      compareIds,
      limitMessage,
      clearLimitMessage,
      isInCompare,
      toggleCompare,
      removeFromCompare,
      clearCompare,
    ]
  );

  return (
    <CompareContext.Provider value={value}>
      {children}
      {limitMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm border border-[#B18D60]/60 bg-[#242424] px-4 py-3 text-xs font-medium text-white shadow-lg"
        >
          {limitMessage}
        </div>
      )}
    </CompareContext.Provider>
  );
}

export function useCompare(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error("useCompare must be used within a CompareProvider");
  }
  return ctx;
}
