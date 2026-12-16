"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type {
  WarrantyCoverageConfig,
  WarrantyCoveredItem,
  WarrantyExcludedItem,
  WarrantyNoteItem,
} from "@/types/product-studio";

interface WarrantyCoverageEditorProps {
  value: WarrantyCoverageConfig;
  warrantyNotice: string;
  shippingNotice: string;
  onChange: (next: WarrantyCoverageConfig) => void;
  onWarrantyNoticeChange: (val: string) => void;
  onShippingNoticeChange: (val: string) => void;
}

const DEFAULT_COVERED: WarrantyCoveredItem[] = [
  { id: "cov-chamber", name: "Grinding Chamber", duration: "15 Years", isEnabled: true, sortOrder: 1 },
  { id: "cov-motor", name: "Motor", duration: "10 Years", isEnabled: true, sortOrder: 2 },
  { id: "cov-electronics", name: "Electronic Parts", duration: "1 Year", isEnabled: true, sortOrder: 3 },
  { id: "cov-vacuum", name: "Vacuum Cleaner (when applicable)", duration: "6 Months", isEnabled: false, sortOrder: 4 },
];

const DEFAULT_EXCLUDED: WarrantyExcludedItem[] = [
  { id: "exc-wheel", name: "Grinding Wheel", isEnabled: true, sortOrder: 1 },
  { id: "exc-plastic", name: "Plastic Parts", isEnabled: true, sortOrder: 2 },
  { id: "exc-rubber", name: "Rubber Parts", isEnabled: true, sortOrder: 3 },
  { id: "exc-cabinet", name: "Wooden Cabinet", isEnabled: true, sortOrder: 4 },
  { id: "exc-doors", name: "Doors and Handles", isEnabled: true, sortOrder: 5 },
  { id: "exc-jalis", name: "Jalis", isEnabled: true, sortOrder: 6 },
  { id: "exc-container", name: "Flour Container", isEnabled: true, sortOrder: 7 },
  { id: "exc-hopper", name: "Top Hopper", isEnabled: true, sortOrder: 8 },
];

const DEFAULT_NOTES: WarrantyNoteItem[] = [
  { id: "note-1", text: "First-year service visits are free.", isEnabled: true, sortOrder: 1 },
  { id: "note-2", text: "After the first year, applicable visit charges apply.", isEnabled: true, sortOrder: 2 },
  { id: "note-3", text: "Remote-area travel charges may apply.", isEnabled: true, sortOrder: 3 },
  { id: "note-4", text: "Invoice required for service registration.", isEnabled: true, sortOrder: 4 },
];

export function getNormalizedWarrantyCoverage(
  raw?: WarrantyCoverageConfig
): WarrantyCoverageConfig {
  return {
    coveredItems: raw?.coveredItems?.length ? raw.coveredItems : DEFAULT_COVERED,
    excludedItems: raw?.excludedItems?.length ? raw.excludedItems : DEFAULT_EXCLUDED,
    additionalNotes: raw?.additionalNotes?.length ? raw.additionalNotes : DEFAULT_NOTES,
    serviceResponseTimeline: raw?.serviceResponseTimeline ?? "24–48 business hours",
    visitCharges: raw?.visitCharges ?? "Free in Year 1; standard visit charges apply thereafter",
    sparePartsConditions: raw?.sparePartsConditions ?? "Genuine CALVIN spares covered as per component warranty",
    remoteAreaPolicy: raw?.remoteAreaPolicy ?? "Nominal travel charges may apply for remote locations",
    serviceRequestUrl: raw?.serviceRequestUrl ?? "https://forms.gle/Kcp5rPxwfji44SWNA",
    proofOfPurchaseRequired: raw?.proofOfPurchaseRequired ?? true,
  };
}

export function WarrantyCoverageEditor({
  value,
  warrantyNotice,
  shippingNotice,
  onChange,
  onWarrantyNoticeChange,
  onShippingNoticeChange,
}: WarrantyCoverageEditorProps) {
  const cfg = getNormalizedWarrantyCoverage(value);

  const toggleCovered = (idx: number, checked: boolean) => {
    const targetName = cfg.coveredItems[idx]?.name.trim().toLowerCase();
    const nextCovered = cfg.coveredItems.map((item, i) =>
      i === idx ? { ...item, isEnabled: checked } : item
    );
    // Mutual exclusion: if enabled in covered, disable matching name in excluded
    const nextExcluded =
      checked && targetName
        ? cfg.excludedItems.map((item) =>
            item.name.trim().toLowerCase() === targetName
              ? { ...item, isEnabled: false }
              : item
          )
        : cfg.excludedItems;
    onChange({ ...cfg, coveredItems: nextCovered, excludedItems: nextExcluded });
  };

  const toggleExcluded = (idx: number, checked: boolean) => {
    const targetName = cfg.excludedItems[idx]?.name.trim().toLowerCase();
    const nextExcluded = cfg.excludedItems.map((item, i) =>
      i === idx ? { ...item, isEnabled: checked } : item
    );
    // Mutual exclusion: if enabled in excluded, disable matching name in covered
    const nextCovered =
      checked && targetName
        ? cfg.coveredItems.map((item) =>
            item.name.trim().toLowerCase() === targetName
              ? { ...item, isEnabled: false }
              : item
          )
        : cfg.coveredItems;
    onChange({ ...cfg, coveredItems: nextCovered, excludedItems: nextExcluded });
  };

  const moveItem = <T extends { sortOrder: number }>(
    list: T[],
    idx: number,
    dir: -1 | 1
  ): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= list.length) return list;
    const next = [...list];
    [next[idx], next[target]] = [next[target], next[idx]];
    return next.map((item, i) => ({ ...item, sortOrder: i + 1 }));
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h4 className="text-sm font-bold text-stone-900">Warranty &amp; Service Coverage Manager</h4>
        <p className="text-xs text-stone-500 mt-1">
          Use the checkboxes below to control what appears under What&apos;s Covered and What&apos;s Not Covered on the product page.
        </p>
      </div>

      {/* Group 1: WHAT'S COVERED */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
              WHAT&apos;S COVERED
            </h5>
            <p className="text-[11px] text-emerald-700">
              Checked items appear in the green What&apos;s Covered card.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...cfg,
                coveredItems: [
                  ...cfg.coveredItems,
                  {
                    id: `cov-${Date.now()}`,
                    name: "",
                    duration: "",
                    description: "",
                    isEnabled: true,
                    sortOrder: cfg.coveredItems.length + 1,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 transition"
          >
            <Plus size={13} />
            + Add Covered Item
          </button>
        </div>

        <div className="space-y-2">
          {cfg.coveredItems.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200/80 bg-white p-2.5"
            >
              <input
                type="checkbox"
                checked={item.isEnabled}
                onChange={(e) => toggleCovered(idx, e.target.checked)}
                className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-700"
                title="Enable in What's Covered"
              />
              <input
                type="text"
                value={item.name}
                onChange={(e) => {
                  const next = cfg.coveredItems.map((c, i) =>
                    i === idx ? { ...c, name: e.target.value } : c
                  );
                  onChange({ ...cfg, coveredItems: next });
                }}
                placeholder="Component name (e.g. Motor)"
                className="flex-1 min-w-[140px] rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-900"
              />
              <input
                type="text"
                value={item.duration}
                onChange={(e) => {
                  const next = cfg.coveredItems.map((c, i) =>
                    i === idx ? { ...c, duration: e.target.value } : c
                  );
                  onChange({ ...cfg, coveredItems: next });
                }}
                placeholder="Duration (e.g. 10 Years)"
                className="w-32 rounded-lg border border-stone-200 px-2.5 py-1 text-xs text-stone-800"
              />
              <input
                type="text"
                value={item.description ?? ""}
                onChange={(e) => {
                  const next = cfg.coveredItems.map((c, i) =>
                    i === idx ? { ...c, description: e.target.value } : c
                  );
                  onChange({ ...cfg, coveredItems: next });
                }}
                placeholder="Optional note"
                className="w-40 rounded-lg border border-stone-200 px-2.5 py-1 text-xs text-stone-600"
              />
              <button
                type="button"
                disabled={idx === 0}
                onClick={() =>
                  onChange({ ...cfg, coveredItems: moveItem(cfg.coveredItems, idx, -1) })
                }
                className="p-1 text-stone-500 hover:text-stone-900 disabled:opacity-30"
              >
                <ArrowUp size={12} />
              </button>
              <button
                type="button"
                disabled={idx === cfg.coveredItems.length - 1}
                onClick={() =>
                  onChange({ ...cfg, coveredItems: moveItem(cfg.coveredItems, idx, 1) })
                }
                className="p-1 text-stone-500 hover:text-stone-900 disabled:opacity-30"
              >
                <ArrowDown size={12} />
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...cfg,
                    coveredItems: cfg.coveredItems.filter((_, i) => i !== idx),
                  })
                }
                className="p-1 text-red-500 hover:text-red-700"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Group 2: WHAT'S NOT COVERED */}
      <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-rose-900">
              WHAT&apos;S NOT COVERED
            </h5>
            <p className="text-[11px] text-rose-700">
              Checked items appear in the What&apos;s Not Covered card.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...cfg,
                excludedItems: [
                  ...cfg.excludedItems,
                  {
                    id: `exc-${Date.now()}`,
                    name: "",
                    explanation: "",
                    isEnabled: true,
                    sortOrder: cfg.excludedItems.length + 1,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#C82026] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#A6191E] transition"
          >
            <Plus size={13} />
            + Add Excluded Item
          </button>
        </div>

        <div className="space-y-2">
          {cfg.excludedItems.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200/80 bg-white p-2.5"
            >
              <input
                type="checkbox"
                checked={item.isEnabled}
                onChange={(e) => toggleExcluded(idx, e.target.checked)}
                className="rounded border-stone-300 text-[#C82026] focus:ring-[#C82026]"
                title="Enable in What's Not Covered"
              />
              <input
                type="text"
                value={item.name}
                onChange={(e) => {
                  const next = cfg.excludedItems.map((c, i) =>
                    i === idx ? { ...c, name: e.target.value } : c
                  );
                  onChange({ ...cfg, excludedItems: next });
                }}
                placeholder="Excluded item (e.g. Grinding Wheel)"
                className="flex-1 min-w-[150px] rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-900"
              />
              <input
                type="text"
                value={item.explanation ?? ""}
                onChange={(e) => {
                  const next = cfg.excludedItems.map((c, i) =>
                    i === idx ? { ...c, explanation: e.target.value } : c
                  );
                  onChange({ ...cfg, excludedItems: next });
                }}
                placeholder="Optional explanation"
                className="flex-1 min-w-[150px] rounded-lg border border-stone-200 px-2.5 py-1 text-xs text-stone-600"
              />
              <button
                type="button"
                disabled={idx === 0}
                onClick={() =>
                  onChange({ ...cfg, excludedItems: moveItem(cfg.excludedItems, idx, -1) })
                }
                className="p-1 text-stone-500 hover:text-stone-900 disabled:opacity-30"
              >
                <ArrowUp size={12} />
              </button>
              <button
                type="button"
                disabled={idx === cfg.excludedItems.length - 1}
                onClick={() =>
                  onChange({ ...cfg, excludedItems: moveItem(cfg.excludedItems, idx, 1) })
                }
                className="p-1 text-stone-500 hover:text-stone-900 disabled:opacity-30"
              >
                <ArrowDown size={12} />
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...cfg,
                    excludedItems: cfg.excludedItems.filter((_, i) => i !== idx),
                  })
                }
                className="p-1 text-red-500 hover:text-red-700"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Group 3: ADDITIONAL WARRANTY NOTES */}
      <div className="rounded-2xl border border-[#E8E2D9] bg-[#FBF8F4] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-stone-900">
              ADDITIONAL WARRANTY NOTES
            </h5>
            <p className="text-[11px] text-stone-500">
              Shown in the Please Note callout below the coverage cards.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...cfg,
                additionalNotes: [
                  ...cfg.additionalNotes,
                  {
                    id: `note-${Date.now()}`,
                    text: "",
                    isEnabled: true,
                    sortOrder: cfg.additionalNotes.length + 1,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black transition"
          >
            <Plus size={13} />
            + Add Note
          </button>
        </div>

        <div className="space-y-2">
          {cfg.additionalNotes.map((note, idx) => (
            <div
              key={note.id}
              className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white p-2.5"
            >
              <input
                type="checkbox"
                checked={note.isEnabled}
                onChange={(e) => {
                  const next = cfg.additionalNotes.map((n, i) =>
                    i === idx ? { ...n, isEnabled: e.target.checked } : n
                  );
                  onChange({ ...cfg, additionalNotes: next });
                }}
                className="rounded border-stone-300 text-[#C82026] focus:ring-[#C82026]"
              />
              <input
                type="text"
                value={note.text}
                onChange={(e) => {
                  const next = cfg.additionalNotes.map((n, i) =>
                    i === idx ? { ...n, text: e.target.value } : n
                  );
                  onChange({ ...cfg, additionalNotes: next });
                }}
                placeholder="Warranty policy note..."
                className="flex-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs text-stone-800"
              />
              <button
                type="button"
                disabled={idx === 0}
                onClick={() =>
                  onChange({ ...cfg, additionalNotes: moveItem(cfg.additionalNotes, idx, -1) })
                }
                className="p-1 text-stone-500 hover:text-stone-900 disabled:opacity-30"
              >
                <ArrowUp size={12} />
              </button>
              <button
                type="button"
                disabled={idx === cfg.additionalNotes.length - 1}
                onClick={() =>
                  onChange({ ...cfg, additionalNotes: moveItem(cfg.additionalNotes, idx, 1) })
                }
                className="p-1 text-stone-500 hover:text-stone-900 disabled:opacity-30"
              >
                <ArrowDown size={12} />
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...cfg,
                    additionalNotes: cfg.additionalNotes.filter((_, i) => i !== idx),
                  })
                }
                className="p-1 text-red-500 hover:text-red-700"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Preserved Policy & Service Settings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-200">
        <div>
          <label className="block text-xs font-bold text-stone-800 mb-1">
            Official Warranty Notice
          </label>
          <input
            type="text"
            value={warrantyNotice}
            onChange={(e) => onWarrantyNoticeChange(e.target.value)}
            className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs text-stone-900"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-stone-800 mb-1">
            Freight &amp; Delivery Notice
          </label>
          <input
            type="text"
            value={shippingNotice}
            onChange={(e) => onShippingNoticeChange(e.target.value)}
            className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs text-stone-900"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-stone-800 mb-1">
            Service Response Timeline
          </label>
          <input
            type="text"
            value={cfg.serviceResponseTimeline ?? ""}
            onChange={(e) => onChange({ ...cfg, serviceResponseTimeline: e.target.value })}
            className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs text-stone-900"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-stone-800 mb-1">
            Service Request URL
          </label>
          <input
            type="url"
            value={cfg.serviceRequestUrl ?? ""}
            onChange={(e) => onChange({ ...cfg, serviceRequestUrl: e.target.value })}
            className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs text-stone-900"
          />
        </div>
      </div>
    </div>
  );
}
