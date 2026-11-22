"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  SlidersHorizontal,
  Type,
  Sparkles,
  ImageIcon,
  Smartphone,
  Monitor,
  ArrowRight,
  Layers,
  Save,
  LoaderCircle,
} from "lucide-react";
import {
  computeGlassStyle,
  type GlassConfig,
} from "@/components/homepage-hero";
import {
  GlassConfigEditor,
  ImageFieldWithUpload,
  strVal,
} from "./hero-studio-utils";

export type HeroStudioEditorProps = {
  content: Record<string, unknown>;
  onChange: (updated: Record<string, unknown>) => void;
  products?: Array<{ id: string; name: string; image: string; price: number }>;
  banners?: Array<{
    id: string;
    title: string;
    subtitle: string | null;
    media_path?: string;
    button_label?: string | null;
    button_href?: string | null;
  }>;
  onSave?: () => Promise<void> | void;
  isSaving?: boolean;
  standalone?: boolean;
};

export default function HeroStudioEditor({
  content,
  onChange,
  products = [],
  banners = [],
  onSave,
  isSaving = false,
  standalone = false,
}: HeroStudioEditorProps) {
  const [heroTab, setHeroTab] = useState<"layout" | "text" | "glass" | "image">("layout");
  const [heroPreviewMode, setHeroPreviewMode] = useState<"desktop" | "mobile">("desktop");

  const heroMode = (content.mode as string) || "carousel";
  const heroLayout = (content.layout as string) || "text-left-image-right";
  const heroHeight = (content.height as string) || "default";
  const heroMaxWidth = (content.maxWidth as string) || "standard";
  const heroVerticalAlign = (content.verticalAlign as string) || "center";

  const heroBadge = ((content.badge as Record<string, unknown>) || {});
  const heroBrand = ((content.brandLockup as Record<string, unknown>) || {});
  const heroHeadline = ((content.headline as Record<string, unknown>) || {});
  const heroSubtitle = ((content.subtitle as Record<string, unknown>) || {});
  const heroCta = ((content.ctaGroup as Record<string, unknown>) || {});
  const heroImage = ((content.image as Record<string, unknown>) || {});

  const badgeGlass = ((heroBadge.glass as GlassConfig) || {});
  const brandGlass = ((heroBrand.glass as GlassConfig) || {});
  const headlineGlass = ((heroHeadline.glass as GlassConfig) || {});
  const subtitleGlass = ((heroSubtitle.glass as GlassConfig) || {});
  const ctaGlass = ((heroCta.glass as GlassConfig) || {});

  const updateBadge = (patch: Record<string, unknown>) => {
    onChange({
      ...content,
      badge: { ...heroBadge, ...patch },
    });
  };

  const updateBadgeGlass = (patch: Partial<GlassConfig>) => {
    onChange({
      ...content,
      badge: { ...heroBadge, glass: { ...badgeGlass, ...patch } },
    });
  };

  const updateBrand = (patch: Record<string, unknown>) => {
    onChange({
      ...content,
      brandLockup: { ...heroBrand, ...patch },
    });
  };

  const updateBrandGlass = (patch: Partial<GlassConfig>) => {
    onChange({
      ...content,
      brandLockup: { ...heroBrand, glass: { ...brandGlass, ...patch } },
    });
  };

  const updateHeadline = (patch: Record<string, unknown>) => {
    onChange({
      ...content,
      headline: { ...heroHeadline, ...patch },
    });
  };

  const updateHeadlineGlass = (patch: Partial<GlassConfig>) => {
    onChange({
      ...content,
      headline: { ...heroHeadline, glass: { ...headlineGlass, ...patch } },
    });
  };

  const updateSubtitle = (patch: Record<string, unknown>) => {
    onChange({
      ...content,
      subtitle: { ...heroSubtitle, ...patch },
    });
  };

  const updateSubtitleGlass = (patch: Partial<GlassConfig>) => {
    onChange({
      ...content,
      subtitle: { ...heroSubtitle, glass: { ...subtitleGlass, ...patch } },
    });
  };

  const updateCta = (patch: Record<string, unknown>) => {
    onChange({
      ...content,
      ctaGroup: { ...heroCta, ...patch },
    });
  };

  const updateCtaGlass = (patch: Partial<GlassConfig>) => {
    onChange({
      ...content,
      ctaGroup: { ...heroCta, glass: { ...ctaGlass, ...patch } },
    });
  };

  const updateImage = (patch: Record<string, unknown>) => {
    onChange({
      ...content,
      image: { ...heroImage, ...patch },
    });
  };

  const previewBadgeStyle = computeGlassStyle(badgeGlass);
  const previewBrandStyle = computeGlassStyle(brandGlass);
  const previewHeadlineStyle = computeGlassStyle(headlineGlass);
  const previewSubtitleStyle = computeGlassStyle(subtitleGlass);
  const previewCtaStyle = computeGlassStyle(ctaGlass);

  const previewImageSrc =
    heroPreviewMode === "mobile" && heroImage.mobileUrl
      ? String(heroImage.mobileUrl)
      : String(heroImage.desktopUrl || "/images/compact-atta-chakki.jpeg");

  return (
    <div className="space-y-6">
      {standalone && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-stone-200">
          <div>
            <h2 className="text-xl font-bold text-stone-900">Hero Studio & Storefront Showcase</h2>
            <p className="text-xs text-stone-500 mt-1">
              Customize typography, individual glass containers, and appliance staging with real-time preview and Supabase persistence.
            </p>
          </div>
          {onSave && (
            <button
              type="button"
              onClick={() => void onSave()}
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#BD2031] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#a01826] transition disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <LoaderCircle size={15} className="animate-spin" />
                  <span>Publishing to Storefront...</span>
                </>
              ) : (
                <>
                  <Save size={15} />
                  <span>Publish Hero Studio Live</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* 1. Real-time Live Interactive Preview Pane */}
      <div className="rounded-2xl border border-stone-200/90 bg-stone-900 text-white overflow-hidden shadow-sm">
        <div className="flex items-center justify-between px-4 py-2.5 bg-stone-950/70 border-b border-stone-800">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-300">
              Live Interactive Hero Preview ({heroMode === "studio" ? "Studio Mode" : "Carousel Mode"})
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-stone-800/80 p-0.5 rounded-lg border border-stone-700/60">
            <button
              type="button"
              onClick={() => setHeroPreviewMode("desktop")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                heroPreviewMode === "desktop"
                  ? "bg-stone-900 text-white shadow-xs"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              <Monitor size={12} />
              <span>Desktop (1440px)</span>
            </button>
            <button
              type="button"
              onClick={() => setHeroPreviewMode("mobile")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                heroPreviewMode === "mobile"
                  ? "bg-stone-900 text-white shadow-xs"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              <Smartphone size={12} />
              <span>Mobile (390px)</span>
            </button>
          </div>
        </div>

        {/* Preview Frame */}
        <div className="p-4 bg-stone-900/60 overflow-x-auto flex justify-center">
          <div
            className={`transition-all duration-300 rounded-xl overflow-hidden border border-stone-800 bg-[#fdfbf7] text-[#141211] shadow-2xl ${
              heroPreviewMode === "mobile" ? "w-[390px]" : "w-full max-w-[1000px]"
            }`}
            style={{ backgroundColor: String(heroImage.backgroundColor || "#fdfbf7") }}
          >
            {heroMode === "carousel" ? (
              <div className="p-8 sm:p-12 relative min-h-[360px] flex flex-col justify-center">
                <div className="max-w-lg space-y-3 relative z-10">
                  <span className="inline-block px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase bg-[#bd2031]/10 text-[#bd2031]">
                    FRESHNESS • CONVENIENCE • HEALTH
                  </span>
                  <div className="text-xl font-bold tracking-tight">
                    CALVIN <span className="text-[#bd2031] font-normal text-base">Aatamaker</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-display font-bold text-stone-900">
                    {banners[0]?.title || "Fresh flour. Feels like home."}
                  </h3>
                  <p className="text-xs text-stone-600 line-clamp-2">
                    {banners[0]?.subtitle || "Bring the goodness of freshly milled flour into your everyday kitchen."}
                  </p>
                  <div className="pt-2 flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#bd2031] text-white">
                      <span>{banners[0]?.button_label || "Explore Aatamakers"}</span>
                      <ArrowRight size={13} />
                    </span>
                    <span className="px-3.5 py-2 rounded-full text-xs font-semibold border border-stone-300 bg-white">
                      Why CALVIN
                    </span>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-stone-200/80 text-[11px] text-stone-500 flex items-center justify-between">
                  <span>{banners.length} database banner slide(s) loaded</span>
                  <Link href="/admin/banners" className="text-[#bd2031] font-semibold hover:underline">
                    Manage Slides ↗
                  </Link>
                </div>
              </div>
            ) : (
              <div className="p-6 sm:p-10 relative">
                <div
                  className={`grid gap-6 items-center ${
                    heroPreviewMode === "mobile" || heroLayout === "centered"
                      ? "grid-cols-1 text-center"
                      : "grid-cols-1 md:grid-cols-12"
                  }`}
                >
                  <div
                    className={`space-y-3 z-10 ${
                      heroPreviewMode === "mobile" || heroLayout === "centered"
                        ? "mx-auto max-w-md items-center flex flex-col"
                        : heroLayout === "text-right-image-left"
                        ? "md:col-span-7 md:order-2"
                        : "md:col-span-7 md:order-1"
                    }`}
                  >
                    {heroBadge.isVisible !== false && Boolean(heroBadge.text) && (
                      <div
                        className="inline-block transition-all"
                        style={{ ...previewBadgeStyle, width: "fit-content" }}
                      >
                        <span
                          className="font-bold tracking-widest text-[10px] uppercase"
                          style={{ color: String(heroBadge.color || "#bd2031") }}
                        >
                          {String(heroBadge.text)}
                        </span>
                      </div>
                    )}

                    {heroBrand.isVisible !== false && (
                      <div
                        className="inline-block transition-all"
                        style={{ ...previewBrandStyle, width: "fit-content" }}
                      >
                        <div className="font-display font-bold tracking-tight text-base sm:text-lg">
                          <span style={{ color: String(heroBrand.color || "#141211") }}>
                            {String(heroBrand.title || "CALVIN")}{" "}
                          </span>
                          <span
                            className="font-normal uppercase text-xs tracking-wider"
                            style={{ color: String(heroBrand.accentColor || "#bd2031") }}
                          >
                            {String(heroBrand.subtitle || "Aatamaker")}
                          </span>
                        </div>
                      </div>
                    )}

                    {heroHeadline.isVisible !== false && (
                      <div className="transition-all" style={previewHeadlineStyle}>
                        <h2
                          className="font-display font-bold leading-tight"
                          style={{
                            color: String(heroHeadline.color || "#141211"),
                            fontSize: heroPreviewMode === "mobile" ? "1.4rem" : "1.85rem",
                          }}
                        >
                          {Boolean(heroHeadline.line1) && <span className="block">{String(heroHeadline.line1)}</span>}
                          {Boolean(heroHeadline.line2) && (
                            <span className="block text-[#bd2031] font-medium italic">
                              {String(heroHeadline.line2)}
                            </span>
                          )}
                        </h2>
                      </div>
                    )}

                    {heroSubtitle.isVisible !== false && Boolean(heroSubtitle.text) && (
                      <div className="transition-all" style={previewSubtitleStyle}>
                        <p
                          className="text-xs leading-relaxed"
                          style={{ color: String(heroSubtitle.color || "#57534e") }}
                        >
                          {String(heroSubtitle.text)}
                        </p>
                      </div>
                    )}

                    {heroCta.isVisible !== false && (
                      <div className="transition-all pt-1" style={previewCtaStyle}>
                        <div className="flex flex-wrap items-center gap-2">
                          {Boolean(heroCta.primaryText) && (
                            <span
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold shadow-xs"
                              style={{
                                backgroundColor: String(heroCta.primaryBgColor || "#bd2031"),
                                color: String(heroCta.primaryTextColor || "#ffffff"),
                              }}
                            >
                              <span>{String(heroCta.primaryText)}</span>
                              <ArrowRight size={13} />
                            </span>
                          )}
                          {Boolean(heroCta.secondaryText) && (
                            <span
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border"
                              style={{
                                backgroundColor: String(heroCta.secondaryBgColor || "#ffffff"),
                                color: String(heroCta.secondaryTextColor || "#141211"),
                                borderColor: "#d9d2c7",
                              }}
                            >
                              <span>{String(heroCta.secondaryText)}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Appliance Staging Image Preview */}
                  <div
                    className={`relative flex items-center justify-center ${
                      heroPreviewMode === "mobile" || heroLayout === "centered"
                        ? "mt-4 order-2"
                        : heroLayout === "text-right-image-left"
                        ? "md:col-span-5 md:order-1"
                        : "md:col-span-5 md:order-2"
                    }`}
                  >
                    {heroImage.pedestalGlow !== false && (
                      <div
                        className="absolute bottom-1 w-3/4 h-8 rounded-full blur-xl pointer-events-none"
                        style={{
                          background:
                            "radial-gradient(circle, rgba(189,32,49,0.3) 0%, rgba(217,184,143,0.35) 45%, rgba(0,0,0,0.15) 80%, transparent 100%)",
                        }}
                      />
                    )}
                    <div className="relative w-48 h-48 sm:w-60 sm:h-60 rounded-xl overflow-hidden drop-shadow-md">
                      <Image
                        src={previewImageSrc}
                        alt={String(heroImage.altText || "CALVIN Aatamaker")}
                        fill
                        unoptimized
                        className="w-full h-full"
                        style={{
                          objectFit: heroImage.displayMode === "cover" ? "cover" : "contain",
                          objectPosition:
                            heroImage.focalPoint === "center"
                              ? "center center"
                              : heroImage.focalPoint === "right"
                              ? "right center"
                              : heroImage.focalPoint === "left"
                              ? "left center"
                              : heroImage.focalPoint === "top"
                              ? "center top"
                              : "center bottom",
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Hero Studio Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 pb-3">
        <button
          type="button"
          onClick={() => setHeroTab("layout")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
            heroTab === "layout"
              ? "bg-stone-900 text-white shadow-xs"
              : "bg-stone-100 text-stone-600 hover:bg-stone-200"
          }`}
        >
          <SlidersHorizontal size={14} />
          <span>1. Layout & Geometry</span>
        </button>
        <button
          type="button"
          onClick={() => setHeroTab("text")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
            heroTab === "text"
              ? "bg-stone-900 text-white shadow-xs"
              : "bg-stone-100 text-stone-600 hover:bg-stone-200"
          }`}
        >
          <Type size={14} />
          <span>2. Text & Typography</span>
        </button>
        <button
          type="button"
          onClick={() => setHeroTab("glass")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
            heroTab === "glass"
              ? "bg-stone-900 text-white shadow-xs"
              : "bg-stone-100 text-stone-600 hover:bg-stone-200"
          }`}
        >
          <Sparkles size={14} />
          <span>3. Individual Glass Containers</span>
        </button>
        <button
          type="button"
          onClick={() => setHeroTab("image")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
            heroTab === "image"
              ? "bg-stone-900 text-white shadow-xs"
              : "bg-stone-100 text-stone-600 hover:bg-stone-200"
          }`}
        >
          <ImageIcon size={14} />
          <span>4. Image & Appliance</span>
        </button>
      </div>

      {/* -------------------------------------------------------------------
          TAB 1: LAYOUT & GEOMETRY
         ------------------------------------------------------------------- */}
      {heroTab === "layout" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-800">
              Hero Showcase Presentation Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                  heroMode === "studio"
                    ? "border-[#BD2031] bg-white ring-2 ring-[#BD2031]/10"
                    : "border-stone-200 bg-white/70 hover:bg-white"
                }`}
              >
                <input
                  type="radio"
                  name="heroMode"
                  value="studio"
                  checked={heroMode === "studio"}
                  onChange={() => onChange({ ...content, mode: "studio" })}
                  className="mt-0.5 text-[#BD2031] focus:ring-[#BD2031]"
                />
                <div>
                  <span className="block text-xs font-bold text-stone-900">
                    Customizable Hero Studio (Recommended)
                  </span>
                  <span className="block text-[11px] text-stone-500 mt-0.5">
                    Luxury appliance showcase with editable typography, individual glass containers, and responsive framing.
                  </span>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                  heroMode === "carousel"
                    ? "border-[#BD2031] bg-white ring-2 ring-[#BD2031]/10"
                    : "border-stone-200 bg-white/70 hover:bg-white"
                }`}
              >
                <input
                  type="radio"
                  name="heroMode"
                  value="carousel"
                  checked={heroMode === "carousel"}
                  onChange={() => onChange({ ...content, mode: "carousel" })}
                  className="mt-0.5 text-[#BD2031] focus:ring-[#BD2031]"
                />
                <div>
                  <span className="block text-xs font-bold text-stone-900">
                    Rotating Banner Carousel (Legacy Slides)
                  </span>
                  <span className="block text-[11px] text-stone-500 mt-0.5">
                    Cycles through database banners managed in the Hero Banners manager.
                  </span>
                </div>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1.5">
              Layout Orientation & Geometry
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
              {[
                { id: "text-left-image-right", label: "Editorial", sub: "Text Left · Image Right" },
                { id: "text-right-image-left", label: "Showcase", sub: "Image Left · Text Right" },
                { id: "centered", label: "Centred", sub: "Centered Stack" },
                { id: "split-equal", label: "Symmetrical", sub: "50/50 Equal Split" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ ...content, layout: opt.id })}
                  className={`p-3 rounded-xl border text-left transition ${
                    heroLayout === opt.id
                      ? "border-[#BD2031] bg-white shadow-xs ring-2 ring-[#BD2031]/15"
                      : "border-stone-200 bg-stone-50 hover:bg-white"
                  }`}
                >
                  <div className="text-xs font-bold text-stone-900">{opt.label}</div>
                  <div className="text-[10px] text-stone-500 mt-0.5">{opt.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
                Section Height
              </label>
              <select
                value={heroHeight}
                onChange={(e) => onChange({ ...content, height: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
              >
                <option value="compact">Compact (420px - 500px)</option>
                <option value="default">Default (480px - 620px)</option>
                <option value="tall">Tall (560px - 720px)</option>
                <option value="screen">Screen Fit (85vh Hero)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
                Content Container Width
              </label>
              <select
                value={heroMaxWidth}
                onChange={(e) => onChange({ ...content, maxWidth: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
              >
                <option value="standard">Standard (80rem / 1280px)</option>
                <option value="wide">Wide (90rem / 1440px)</option>
                <option value="narrow">Focused (64rem / 1024px)</option>
                <option value="full">Full Width Edge-to-Edge</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
                Vertical Content Alignment
              </label>
              <select
                value={heroVerticalAlign}
                onChange={(e) => onChange({ ...content, verticalAlign: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
              >
                <option value="center">Centered Alignment</option>
                <option value="top">Top Aligned</option>
                <option value="bottom">Bottom Aligned</option>
              </select>
            </div>
          </div>

          {heroMode === "carousel" && (
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-stone-900">Active Carousel Banners</h4>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    {banners.length} promotional slide(s) in database.
                  </p>
                </div>
                <Link
                  href="/admin/banners"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#BD2031] transition"
                >
                  <Layers size={13} />
                  <span>Manage Hero Slides ↗</span>
                </Link>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-600 mb-1">
                  Autoplay Rotation Interval (Seconds)
                </label>
                <input
                  type="number"
                  min={2}
                  max={20}
                  value={Number(content.autoplaySeconds) || 5}
                  onChange={(e) =>
                    onChange({ ...content, autoplaySeconds: Number(e.target.value) || 5 })
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#BD2031]"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* -------------------------------------------------------------------
          TAB 2: TEXT & TYPOGRAPHY
         ------------------------------------------------------------------- */}
      {heroTab === "text" && (
        <div className="space-y-5">
          {/* 1. Announcement / Eyebrow Badge */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2">
              <span className="text-xs font-bold text-stone-900">1. Eyebrow Announcement Badge</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={heroBadge.isVisible !== false}
                  onChange={(e) => updateBadge({ isVisible: e.target.checked })}
                  className="w-4 h-4 rounded text-[#BD2031] focus:ring-[#BD2031]"
                />
                <span className="text-xs font-semibold text-stone-600">Visible</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Badge Text
                </label>
                <input
                  type="text"
                  value={strVal(heroBadge.text, "FRESHNESS • CONVENIENCE • HEALTH")}
                  onChange={(e) => updateBadge({ text: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs outline-none focus:border-[#BD2031]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Badge Text Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={strVal(heroBadge.color, "#bd2031")}
                    onChange={(e) => updateBadge({ color: e.target.value })}
                    className="w-8 h-8 rounded-lg cursor-pointer border border-stone-200 p-0.5"
                  />
                  <input
                    type="text"
                    value={strVal(heroBadge.color, "#bd2031")}
                    onChange={(e) => updateBadge({ color: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 px-2.5 py-1.5 text-xs font-mono outline-none focus:border-[#BD2031]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Brand Lockup */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2">
              <span className="text-xs font-bold text-stone-900">2. Brand Lockup</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={heroBrand.isVisible !== false}
                  onChange={(e) => updateBrand({ isVisible: e.target.checked })}
                  className="w-4 h-4 rounded text-[#BD2031] focus:ring-[#BD2031]"
                />
                <span className="text-xs font-semibold text-stone-600">Visible</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Brand Title
                </label>
                <input
                  type="text"
                  value={strVal(heroBrand.title, "CALVIN")}
                  onChange={(e) => updateBrand({ title: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-bold outline-none focus:border-[#BD2031]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Brand Tag / Subtitle
                </label>
                <input
                  type="text"
                  value={strVal(heroBrand.subtitle, "Aatamaker")}
                  onChange={(e) => updateBrand({ subtitle: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs outline-none focus:border-[#BD2031]"
                />
              </div>
            </div>
          </div>

          {/* 3. Main Headline */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2">
              <span className="text-xs font-bold text-stone-900">3. Main Headline (Multi-Line Editorial)</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={heroHeadline.isVisible !== false}
                  onChange={(e) => updateHeadline({ isVisible: e.target.checked })}
                  className="w-4 h-4 rounded text-[#BD2031] focus:ring-[#BD2031]"
                />
                <span className="text-xs font-semibold text-stone-600">Visible</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Headline Line 1
                </label>
                <input
                  type="text"
                  value={strVal(heroHeadline.line1, "Wholesome, Fresh Atta,")}
                  onChange={(e) => updateHeadline({ line1: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold outline-none focus:border-[#BD2031]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Headline Line 2 (Crimson Accent)
                </label>
                <input
                  type="text"
                  value={strVal(heroHeadline.line2, "Milled Pure at Home")}
                  onChange={(e) => updateHeadline({ line2: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-[#bd2031] outline-none focus:border-[#BD2031]"
                />
              </div>
            </div>
          </div>

          {/* 4. Subtitle / Description */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2">
              <span className="text-xs font-bold text-stone-900">4. Narrative Subtitle / Description</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={heroSubtitle.isVisible !== false}
                  onChange={(e) => updateSubtitle({ isVisible: e.target.checked })}
                  className="w-4 h-4 rounded text-[#BD2031] focus:ring-[#BD2031]"
                />
                <span className="text-xs font-semibold text-stone-600">Visible</span>
              </label>
            </div>
            <div>
              <textarea
                rows={3}
                value={strVal(
                  heroSubtitle.text,
                  "Experience 100% natural nutrition with heavy-duty cold grinding technology. Preserve vital bran and germ for genuinely healthier, softer rotis."
                )}
                onChange={(e) => updateSubtitle({ text: e.target.value })}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs outline-none focus:border-[#BD2031]"
              />
            </div>
          </div>

          {/* 5. CTA Buttons */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2">
              <span className="text-xs font-bold text-stone-900">5. Call-to-Action (CTA) Action Buttons</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={heroCta.isVisible !== false}
                  onChange={(e) => updateCta({ isVisible: e.target.checked })}
                  className="w-4 h-4 rounded text-[#BD2031] focus:ring-[#BD2031]"
                />
                <span className="text-xs font-semibold text-stone-600">Visible</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 p-3 rounded-xl border border-stone-200 bg-stone-50">
                <span className="block text-[11px] font-bold text-stone-700">Primary Button</span>
                <input
                  type="text"
                  placeholder="Button Label"
                  value={strVal(heroCta.primaryText, "Shop Atta Chakki")}
                  onChange={(e) => updateCta({ primaryText: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#BD2031]"
                />
                <input
                  type="text"
                  placeholder="Destination URL"
                  value={strVal(heroCta.primaryUrl, "/products")}
                  onChange={(e) => updateCta({ primaryUrl: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-mono outline-none focus:border-[#BD2031]"
                />
              </div>

              <div className="space-y-2 p-3 rounded-xl border border-stone-200 bg-stone-50">
                <span className="block text-[11px] font-bold text-stone-700">Secondary Button</span>
                <input
                  type="text"
                  placeholder="Button Label"
                  value={strVal(heroCta.secondaryText, "Why CALVIN")}
                  onChange={(e) => updateCta({ secondaryText: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#BD2031]"
                />
                <input
                  type="text"
                  placeholder="Destination URL"
                  value={strVal(heroCta.secondaryUrl, "/#why-calvin")}
                  onChange={(e) => updateCta({ secondaryUrl: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-mono outline-none focus:border-[#BD2031]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------------
          TAB 3: INDIVIDUAL GLASS CONTAINERS
         ------------------------------------------------------------------- */}
      {heroTab === "glass" && (
        <div className="space-y-5">
          <p className="text-xs text-stone-500">
            Per the design specifications, each hero element has its own independent frosted-glass card with custom opacity, blur, border, padding, and subtle shadows.
          </p>

          <GlassConfigEditor
            title="1. Eyebrow Badge Glass Container"
            subtitle="Frosted pill badge wrapper around freshness guarantee text"
            config={badgeGlass}
            onChange={updateBadgeGlass}
          />

          <GlassConfigEditor
            title="2. Brand Lockup Glass Container"
            subtitle="Optional glass background behind CALVIN Aatamaker title lockup"
            config={brandGlass}
            onChange={updateBrandGlass}
          />

          <GlassConfigEditor
            title="3. Main Headline Glass Container"
            subtitle="Independent frosted card framing the 2-line editorial headline"
            config={headlineGlass}
            onChange={updateHeadlineGlass}
          />

          <GlassConfigEditor
            title="4. Subtitle / Narrative Glass Container"
            subtitle="Frosted glass card surrounding the product description"
            config={subtitleGlass}
            onChange={updateSubtitleGlass}
          />

          <GlassConfigEditor
            title="5. Action Buttons Glass Container"
            subtitle="Glass container docking the primary and secondary CTA buttons"
            config={ctaGlass}
            onChange={updateCtaGlass}
          />
        </div>
      )}

      {/* -------------------------------------------------------------------
          TAB 4: IMAGE & APPLIANCE
         ------------------------------------------------------------------- */}
      {heroTab === "image" && (
        <div className="space-y-5">
          <div className="space-y-4">
            <ImageFieldWithUpload
              label="Primary Desktop Appliance Image"
              value={strVal(heroImage.desktopUrl, "/images/compact-atta-chakki.jpeg")}
              onChange={(url) => updateImage({ desktopUrl: url })}
              altValue={strVal(heroImage.altText, "CALVIN Domestic Flour Mill in modern Indian kitchen")}
              onAltChange={(alt) => updateImage({ altText: alt })}
              presets={[
                { label: "Domestic Chakki", url: "/images/compact-atta-chakki.jpeg" },
                { label: "Original Source", url: "/images/compact-atta-chakki-source.jpeg" },
              ]}
            />

            <ImageFieldWithUpload
              label="Mobile Appliance Image (Optional Override)"
              value={strVal(heroImage.mobileUrl)}
              onChange={(url) => updateImage({ mobileUrl: url })}
              presets={[
                { label: "Same as Desktop", url: strVal(heroImage.desktopUrl, "/images/compact-atta-chakki.jpeg") },
              ]}
            />

            {/* Product Quick-Select from Catalog */}
            {products.length > 0 && (
              <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-2 shadow-2xs">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                  Select Appliance Directly from Active Catalog
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {products.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        updateImage({
                          desktopUrl: p.image,
                          selectedProductId: p.id,
                          altText: p.name,
                        })
                      }
                      className={`p-2 rounded-xl border text-left transition flex items-center gap-2 ${
                        heroImage.selectedProductId === p.id
                          ? "border-[#BD2031] bg-white ring-2 ring-[#BD2031]/15"
                          : "border-stone-200 bg-stone-50 hover:bg-white"
                      }`}
                    >
                      <div className="relative w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-stone-200">
                        <Image src={p.image} alt={p.name} fill unoptimized className="object-cover" />
                      </div>
                      <span className="text-[11px] font-semibold text-stone-800 truncate">{p.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Display Mode, Focal Point & Effects */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
                  Appliance Display Mode
                </label>
                <select
                  value={strVal(heroImage.displayMode, "contain")}
                  onChange={(e) => updateImage({ displayMode: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                >
                  <option value="contain">Contain (Full appliance visible, no cropping)</option>
                  <option value="cover">Cover (Fills stage completely)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
                  Focal Point / Crop Alignment
                </label>
                <select
                  value={strVal(heroImage.focalPoint, "center")}
                  onChange={(e) => updateImage({ focalPoint: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                >
                  <option value="center">Center / Balance</option>
                  <option value="left">Left Aligned</option>
                  <option value="right">Right Aligned</option>
                  <option value="top">Top Lid Focus</option>
                  <option value="bottom">Bottom Base Focus</option>
                </select>
              </div>
            </div>

            {/* Floating Animation & Pedestal Glow Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="flex items-center gap-3 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={heroImage.floatingAnimation !== false}
                  onChange={(e) => updateImage({ floatingAnimation: e.target.checked })}
                  className="w-4 h-4 rounded text-[#BD2031] focus:ring-[#BD2031]"
                />
                <div>
                  <span className="block text-xs font-bold text-stone-900">Subtle Floating Animation</span>
                  <span className="block text-[10px] text-stone-500">Smooth 6s vertical levitation</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={heroImage.pedestalGlow !== false}
                  onChange={(e) => updateImage({ pedestalGlow: e.target.checked })}
                  className="w-4 h-4 rounded text-[#BD2031] focus:ring-[#BD2031]"
                />
                <div>
                  <span className="block text-xs font-bold text-stone-900">Illuminated Pedestal Glow</span>
                  <span className="block text-[10px] text-stone-500">Ambient crimson/champagne shadow underneath</span>
                </div>
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
