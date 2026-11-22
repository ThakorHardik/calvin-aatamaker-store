"use client";

import { useState } from "react";
import Image from "next/image";
import { Upload, Image as ImageIcon } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { type GlassConfig } from "@/components/homepage-hero";

export function strVal(val: unknown, fallback = ""): string {
  return typeof val === "string" ? val : fallback;
}

export function ImageFieldWithUpload({
  label,
  value,
  onChange,
  altValue,
  onAltChange,
  presets = [],
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  altValue?: string;
  onAltChange?: (alt: string) => void;
  presets?: Array<{ label: string; url: string }>;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUploadError("Please select a valid image file (JPG, PNG, WebP).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError("Image file size must be less than 10 MB.");
      return;
    }

    setUploading(true);
    setUploadError(null);

    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const cleanFileName = `cms-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${ext}`;
      const storagePath = `cms/${cleanFileName}`;

      const { error: uploadErr } = await supabase.storage
        .from("product-media")
        .upload(storagePath, file, {
          cacheControl: "3600",
          upsert: true,
          contentType: file.type,
        });

      if (uploadErr) {
        throw uploadErr;
      }

      const { data: pubData } = supabase.storage
        .from("product-media")
        .getPublicUrl(storagePath);

      onChange(pubData.publicUrl);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to upload image.";
      setUploadError(msg);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2 p-3.5 rounded-2xl border border-stone-200 bg-stone-50">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-stone-700">
          {label}
        </label>
        {uploading && (
          <span className="text-[11px] font-semibold text-amber-700 animate-pulse">
            Uploading to storage...
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        {value ? (
          <div className="relative h-16 w-16 rounded-xl border border-stone-200 bg-white overflow-hidden shrink-0 shadow-2xs">
            <Image
              src={value}
              alt={altValue || label}
              fill
              className="object-cover"
              unoptimized
            />
          </div>
        ) : (
          <div className="h-16 w-16 rounded-xl border border-dashed border-stone-300 bg-white flex items-center justify-center shrink-0 text-stone-400">
            <ImageIcon size={22} />
          </div>
        )}

        <div className="flex-1 space-y-1.5 min-w-0">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Image URL or storage path"
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-mono outline-none focus:border-[#BD2031]"
          />

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-lg bg-stone-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#BD2031] transition">
              <Upload size={12} />
              <span>{uploading ? "Uploading..." : "Upload New File"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={uploading}
                className="hidden"
              />
            </label>

            {presets.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onChange(p.url)}
                className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-[10px] font-medium text-stone-600 hover:bg-stone-100 transition"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {uploadError && (
        <p className="text-[11px] font-semibold text-red-600">{uploadError}</p>
      )}

      {onAltChange && (
        <div className="pt-1">
          <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block mb-0.5">
            Image Alt Text (for SEO & Accessibility)
          </label>
          <input
            type="text"
            value={altValue || ""}
            onChange={(e) => onAltChange(e.target.value)}
            placeholder="Descriptive image summary"
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#BD2031]"
          />
        </div>
      )}
    </div>
  );
}

export function GlassConfigEditor({
  title,
  subtitle,
  config,
  onChange,
}: {
  title: string;
  subtitle?: string;
  config?: GlassConfig;
  onChange: (patch: Partial<GlassConfig>) => void;
}) {
  const c = config || {};
  const isEnabled = c.enabled !== false;
  const bgOpacity = typeof c.bgOpacity === "number" ? c.bgOpacity : 0.88;
  const borderOpacity = typeof c.borderOpacity === "number" ? c.borderOpacity : 0.75;

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-stone-100">
        <div>
          <h4 className="text-xs font-bold text-stone-900">{title}</h4>
          {subtitle && <p className="text-[11px] text-stone-500 mt-0.5">{subtitle}</p>}
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={isEnabled}
            onChange={(e) => onChange({ enabled: e.target.checked })}
            className="w-4 h-4 rounded text-[#BD2031] focus:ring-[#BD2031]"
          />
          <span className="text-xs font-bold text-stone-700">
            {isEnabled ? "Glass Enabled" : "Plain / Transparent"}
          </span>
        </label>
      </div>

      {isEnabled && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-1">
          {/* Background Opacity */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
              Background Opacity ({Math.round(bgOpacity * 100)}%)
            </label>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={bgOpacity}
              onChange={(e) => onChange({ bgOpacity: parseFloat(e.target.value) })}
              className="w-full accent-[#BD2031]"
            />
          </div>

          {/* Backdrop Blur */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
              Blur Strength
            </label>
            <select
              value={c.blurStrength || "md"}
              onChange={(e) => onChange({ blurStrength: e.target.value as GlassConfig["blurStrength"] })}
              className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#BD2031]"
            >
              <option value="none">None (0px)</option>
              <option value="sm">Subtle (4px)</option>
              <option value="md">Medium (10px)</option>
              <option value="lg">Heavy (18px)</option>
              <option value="xl">Ultra (26px)</option>
            </select>
          </div>

          {/* Border Color & Opacity */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
              Border Color & Opacity ({Math.round(borderOpacity * 100)}%)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={c.borderColor || "#eae3d8"}
                onChange={(e) => onChange({ borderColor: e.target.value })}
                className="w-8 h-8 rounded-lg cursor-pointer border border-stone-200 p-0.5"
              />
              <input
                type="range"
                min="0.0"
                max="1.0"
                step="0.05"
                value={borderOpacity}
                onChange={(e) => onChange({ borderOpacity: parseFloat(e.target.value) })}
                className="w-full accent-[#BD2031]"
              />
            </div>
          </div>

          {/* Shadow Strength */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
              Shadow Strength
            </label>
            <select
              value={c.shadowStrength || "sm"}
              onChange={(e) => onChange({ shadowStrength: e.target.value as GlassConfig["shadowStrength"] })}
              className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#BD2031]"
            >
              <option value="none">None</option>
              <option value="sm">Soft (sm)</option>
              <option value="md">Elevated (md)</option>
              <option value="lg">Floating (lg)</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
