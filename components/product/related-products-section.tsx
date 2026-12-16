"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface RelatedProductItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price: number | null;
  category_id: string | null;
  product_images?: Array<{
    storage_path: string;
    is_primary: boolean;
    sort_order: number;
  }>;
}

interface RelatedProductsSectionProps {
  currentProductId: string;
  categoryId?: string | null;
}

function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function RelatedProductsSection({
  currentProductId,
  categoryId,
}: RelatedProductsSectionProps) {
  const [items, setItems] = useState<RelatedProductItem[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadRelated() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, name, slug, price, compare_at_price, category_id, product_images(storage_path, is_primary, sort_order)"
        )
        .eq("is_active", true)
        .neq("id", currentProductId)
        .order("sort_order", { ascending: true })
        .limit(16);

      if (cancelled || error || !data) return;

      const typed = data as RelatedProductItem[];
      const sameCategory = categoryId
        ? typed.filter((p) => p.category_id === categoryId)
        : [];
      const others = categoryId
        ? typed.filter((p) => p.category_id !== categoryId)
        : typed;

      const combined: RelatedProductItem[] = [];
      const seen = new Set<string>();
      for (const p of [...sameCategory, ...others]) {
        if (!seen.has(p.id)) {
          seen.add(p.id);
          combined.push(p);
        }
        if (combined.length >= 4) break;
      }

      if (!cancelled) {
        setItems(combined);
      }
    }

    void loadRelated();
    return () => {
      cancelled = true;
    };
  }, [currentProductId, categoryId]);

  if (items.length < 2) {
    return null;
  }

  return (
    <section
      aria-label="You May Also Like"
      className="mt-16 pt-12 border-t border-[#E8E2D9]"
    >
      <div className="text-center max-w-2xl mx-auto mb-8">
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#242424] uppercase">
          YOU MAY ALSO LIKE
        </h2>
        <p className="mt-1.5 text-sm text-[#77716B]">
          Explore more thoughtfully crafted Aatamakers from CALVIN.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {items.map((item) => {
          const sortedImages = [...(item.product_images ?? [])].sort(
            (a, b) =>
              Number(b.is_primary) - Number(a.is_primary) ||
              a.sort_order - b.sort_order
          );
          const supabase = createClient();
          const imageUrl = sortedImages[0]?.storage_path
            ? sortedImages[0].storage_path.startsWith("http")
              ? sortedImages[0].storage_path
              : supabase.storage
                  .from("product-media")
                  .getPublicUrl(sortedImages[0].storage_path).data.publicUrl
            : null;
          const hasDiscount =
            item.compare_at_price !== null &&
            item.compare_at_price > item.price;
          const discountPercent = hasDiscount
            ? Math.round(
                ((item.compare_at_price! - item.price) /
                  item.compare_at_price!) *
                  100
              )
            : 0;

          return (
            <Link
              key={item.id}
              href={`/products/${item.slug}`}
              className="group flex flex-col rounded-2xl border border-[#E8E2D9] bg-white overflow-hidden transition-all duration-200 hover:border-[#C82026]/40 hover:shadow-md"
            >
              <div className="relative aspect-[4/3] w-full bg-[#FBF8F4] p-4 flex items-center justify-center overflow-hidden">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={item.name}
                    className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                  />
                ) : (
                  <div className="text-xs text-[#77716B]">Image unavailable</div>
                )}
                {hasDiscount && discountPercent > 0 && (
                  <span className="absolute top-3 left-3 rounded-full bg-[#C82026] px-2.5 py-0.5 text-[10px] font-bold text-white">
                    {discountPercent}% OFF
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#242424] line-clamp-2 group-hover:text-[#C82026] transition-colors">
                    {item.name}
                  </h3>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-sm font-bold text-[#242424] tabular-nums">
                      {formatINR(item.price)}
                    </span>
                    {hasDiscount && (
                      <span className="text-xs text-[#77716B] line-through tabular-nums">
                        {formatINR(item.compare_at_price!)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#C82026]">
                  <span>View Product</span>
                  <ArrowRight
                    size={13}
                    className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                  />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
