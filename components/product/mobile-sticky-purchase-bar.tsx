"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingCart, Sparkles } from "lucide-react";

interface MobileStickyPurchaseBarProps {
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    stock_quantity: number;
    is_customisable?: boolean;
  };
  thumbnailUrl?: string | null;
  currentPrice: number;
  isAvailable: boolean;
  isAdding: boolean;
  onAddToCart: () => void;
  onBuyNow?: () => void;
  selectedVariantId?: string | null;
  quantity: number;
  targetBuyPanelId?: string;
}

function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function MobileStickyPurchaseBar({
  product,
  thumbnailUrl,
  currentPrice,
  isAvailable,
  isAdding,
  onAddToCart,
  onBuyNow,
  selectedVariantId,
  quantity,
  targetBuyPanelId = "main-add-to-cart-btn",
}: MobileStickyPurchaseBarProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const target =
      document.getElementById("main-add-to-cart-btn") ||
      document.getElementById(targetBuyPanelId) ||
      document.getElementById("main-buy-panel");

    if (!target) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Show sticky bar when the main purchase action scrolls out of view above the viewport
        setIsVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      {
        threshold: 0,
      }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [targetBuyPanelId]);

  if (!isVisible || !isAvailable) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#EAE3D8] bg-white/95 px-4 py-3 shadow-[0_-6px_24px_rgba(20,18,17,0.08)] backdrop-blur-md pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-300">
      <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-4">
        {/* Left: Thumbnail + Product Name + Price */}
        <div className="flex items-center gap-3 min-w-0">
          {thumbnailUrl && (
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-50 p-1">
              <Image
                src={thumbnailUrl}
                alt={product.name}
                width={44}
                height={44}
                unoptimized
                className="h-full w-full object-contain"
              />
            </div>
          )}

          <div className="min-w-0">
            <span className="block text-xs font-bold text-stone-500 truncate">
              {product.name}
            </span>
            <span className="block text-base font-black text-stone-900 leading-tight">
              {formatINR(Number(currentPrice))}
            </span>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {product.is_customisable && (
            <Link
              href={`/products/${product.slug}/customize?variant=${
                selectedVariantId ?? ""
              }&quantity=${quantity}`}
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 shadow-2xs hover:bg-amber-100 transition"
            >
              <Sparkles size={13} className="text-amber-700" />
              <span>Studio</span>
            </Link>
          )}

          <button
            type="button"
            disabled={!isAvailable || isAdding}
            onClick={onAddToCart}
            className="flex-1 sm:flex-initial min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl bg-[#C82026] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#A6191E] disabled:opacity-50 transition active:scale-95"
          >
            <ShoppingCart size={14} />
            <span>{isAdding ? "Adding…" : "Add to Cart"}</span>
          </button>

          {onBuyNow && (
            <button
              type="button"
              disabled={!isAvailable || isAdding}
              onClick={onBuyNow}
              className="flex-1 sm:flex-initial min-h-[40px] flex items-center justify-center rounded-xl bg-[#242424] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-black disabled:opacity-50 transition active:scale-95"
            >
              Buy Now
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
