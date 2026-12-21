"use client";

import { ArrowLeftRight } from "lucide-react";
import {
  isEligibleForCompare,
  useCompare,
  type ComparableProductInput,
} from "@/components/compare/compare-provider";

interface CompareButtonProps {
  product: ComparableProductInput;
  variant?: "icon" | "button";
  className?: string;
}

export function CompareButton({
  product,
  variant = "icon",
  className = "",
}: CompareButtonProps) {
  const { isInCompare, toggleCompare } = useCompare();

  if (!isEligibleForCompare(product)) {
    return null;
  }

  const selected = isInCompare(product.id);
  const label = selected ? "Remove from Compare" : "Add to Compare";

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    toggleCompare(product);
  }

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={selected}
        aria-label={label}
        title={label}
        className={`inline-flex items-center justify-center gap-2 border px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
          selected
            ? "border-[#242424] bg-[#242424] text-white hover:bg-[#3A3A3A]"
            : "border-[#D8CFC2] bg-white text-[#242424] hover:border-[#242424] hover:bg-[#FAF7F2]"
        } ${className}`}
      >
        <ArrowLeftRight size={15} />
        <span>{selected ? "Added to Compare" : "Add to Compare"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={selected}
      aria-label={label}
      title={label}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors cursor-pointer ${
        selected
          ? "border-[#242424] bg-[#242424] text-white hover:bg-[#3A3A3A]"
          : "border-[#E8E0D4] bg-white/95 text-[#242424] hover:border-[#242424] hover:bg-[#FAF7F2]"
      } ${className}`}
    >
      <ArrowLeftRight size={14} />
    </button>
  );
}
