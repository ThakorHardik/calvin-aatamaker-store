"use client";

import { useMemo, useState } from "react";
import {
  Award,
  BatteryCharging,
  CheckCircle2,
  Clock,
  Cog,
  Cpu,
  Flame,
  Gauge,
  Heart,
  Layers,
  Leaf,
  Lock,
  Monitor,
  Package,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  Snowflake,
  Sparkles,
  Star,
  Thermometer,
  Truck,
  Volume2,
  Wheat,
  Wind,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";

export const LUCIDE_ICON_MAP: Record<string, LucideIcon> = {
  Zap,
  ShieldCheck,
  Settings,
  Sparkles,
  Monitor,
  Layers,
  Wind,
  Gauge,
  Cog,
  Snowflake,
  Lock,
  Leaf,
  Award,
  BatteryCharging,
  CheckCircle2,
  Clock,
  Cpu,
  Flame,
  Heart,
  Package,
  Sliders,
  Star,
  Thermometer,
  Truck,
  Volume2,
  Wheat,
  Wrench,
};

export function renderLucideIcon(
  iconName?: string,
  size = 16,
  className = ""
) {
  if (!iconName) return null;
  const Icon = LUCIDE_ICON_MAP[iconName];
  if (!Icon) return null;
  return <Icon size={size} className={className} />;
}

interface LucideIconPickerProps {
  value?: string;
  onChange: (iconName: string) => void;
}

export function LucideIconPicker({ value, onChange }: LucideIconPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const names = Object.keys(LUCIDE_ICON_MAP);
    if (!q) return names;
    return names.filter((n) => n.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex w-full items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-800 hover:border-stone-300"
      >
        <span className="inline-flex items-center gap-2">
          {value && LUCIDE_ICON_MAP[value] ? (
            <>
              <span className="text-[#C82026]">{renderLucideIcon(value, 14)}</span>
              <span className="font-medium">{value}</span>
            </>
          ) : (
            <span className="text-stone-400">No icon</span>
          )}
        </span>
        <span className="text-[10px] text-stone-400">Select</span>
      </button>

      {open && (
        <div className="absolute left-0 top-full z-30 mt-1 w-64 rounded-xl border border-stone-200 bg-white p-2.5 shadow-lg">
          <div className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-2 py-1 mb-2">
            <Search size={12} className="text-stone-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search icons..."
              className="w-full text-xs text-stone-800 focus:outline-hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-stone-400 hover:text-stone-700"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            className="mb-1.5 w-full rounded-md px-2 py-1 text-left text-[11px] text-stone-500 hover:bg-stone-100"
          >
            No icon
          </button>

          <div className="grid grid-cols-4 gap-1 max-h-44 overflow-y-auto">
            {filtered.map((name) => {
              const selected = value === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    onChange(name);
                    setOpen(false);
                  }}
                  title={name}
                  className={`flex flex-col items-center justify-center gap-1 rounded-lg p-1.5 text-[10px] transition ${
                    selected
                      ? "bg-[#C82026]/10 text-[#C82026] font-semibold"
                      : "text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  {renderLucideIcon(name, 15)}
                  <span className="truncate w-full text-center">{name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
