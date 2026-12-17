"use client";

import type { CategoryCollectionConfigItem } from "@/components/storefront/homepage-category-collections";
import { Eye, EyeOff, MoveDown, MoveUp, Plus, Trash2 } from "lucide-react";

interface CategoryCollectionsEditorProps {
  categories: Array<{ id: string; name: string }>;
  value: CategoryCollectionConfigItem[];
  onChange: (next: CategoryCollectionConfigItem[]) => void;
}

export function CategoryCollectionsEditor({
  categories,
  value,
  onChange,
}: CategoryCollectionsEditorProps) {
  const handleAdd = () => {
    const firstCat = categories[0];
    if (!firstCat) return;
    const nextItem: CategoryCollectionConfigItem = {
      id: `cat-col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      categoryId: firstCat.id,
      heading: firstCat.name,
      subtitle: "",
      isEnabled: true,
      maxProducts: 8,
    };
    onChange([...value, nextItem]);
  };

  const updateItem = (id: string, patch: Partial<CategoryCollectionConfigItem>) => {
    onChange(value.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const removeItem = (id: string) => {
    onChange(value.filter((item) => item.id !== id));
  };

  return (
    <div className="mt-4 rounded-2xl border border-[#EAE3D8] bg-[#FAF7F2] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE3D8] pb-2.5">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#414D43]">
            Category-Wise Horizontal Collections
          </h4>
          <p className="text-[11px] text-[#5E5854]">
            Configure individual category rows displayed below Best Sellers.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          disabled={categories.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#414D43] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2B332D] disabled:opacity-50"
        >
          <Plus size={13} /> Add Category Collection
        </button>
      </div>

      {value.length === 0 ? (
        <p className="text-xs text-[#5E5854] py-2">
          No custom category collections configured yet. Click &ldquo;Add Category Collection&rdquo; to add one.
        </p>
      ) : (
        <div className="space-y-3">
          {value.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#DED6CB] bg-white p-3 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#141211]">
                    #{idx + 1} {item.heading || "Untitled Collection"}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      item.isEnabled
                        ? "bg-[#414D43] text-white"
                        : "bg-[#EAE3D8] text-[#5E5854]"
                    }`}
                  >
                    {item.isEnabled ? "Enabled" : "Hidden"}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => updateItem(item.id, { isEnabled: !item.isEnabled })}
                    title={item.isEnabled ? "Hide collection" : "Show collection"}
                    className="rounded-md border border-[#DED6CB] p-1.5 text-[#414D43] hover:bg-[#FAF7F2]"
                  >
                    {item.isEnabled ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    title="Move up"
                    className="rounded-md border border-[#DED6CB] p-1.5 text-[#414D43] hover:bg-[#FAF7F2] disabled:opacity-40"
                  >
                    <MoveUp size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === value.length - 1}
                    title="Move down"
                    className="rounded-md border border-[#DED6CB] p-1.5 text-[#414D43] hover:bg-[#FAF7F2] disabled:opacity-40"
                  >
                    <MoveDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    title="Remove collection"
                    className="rounded-md border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <label className="block text-[11px] font-medium text-[#5E5854]">
                  Category
                  <select
                    value={item.categoryId}
                    onChange={(e) => {
                      const cat = categories.find((c) => c.id === e.target.value);
                      updateItem(item.id, {
                        categoryId: e.target.value,
                        heading: cat ? cat.name : item.heading,
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-[#DED6CB] bg-white px-2.5 py-1.5 text-xs text-[#141211]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-[11px] font-medium text-[#5E5854]">
                  Heading
                  <input
                    type="text"
                    value={item.heading}
                    onChange={(e) => updateItem(item.id, { heading: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#DED6CB] px-2.5 py-1.5 text-xs text-[#141211]"
                  />
                </label>

                <label className="block text-[11px] font-medium text-[#5E5854]">
                  Subtitle (Optional)
                  <input
                    type="text"
                    value={item.subtitle || ""}
                    onChange={(e) => updateItem(item.id, { subtitle: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#DED6CB] px-2.5 py-1.5 text-xs text-[#141211]"
                  />
                </label>

                <label className="block text-[11px] font-medium text-[#5E5854]">
                  Max Products
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={item.maxProducts}
                    onChange={(e) =>
                      updateItem(item.id, { maxProducts: Math.max(1, Number(e.target.value) || 8) })
                    }
                    className="mt-1 w-full rounded-lg border border-[#DED6CB] px-2.5 py-1.5 text-xs text-[#141211]"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
