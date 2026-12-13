"use client";

import { useState } from "react";
import Image from "next/image";
import {
  SlidersHorizontal,
  Type,
  Sparkles,
  ImageIcon,
  Smartphone,
  Tablet,
  Monitor,
  ArrowRight,
  Save,
  LoaderCircle,
  RotateCcw,
  X,
} from "lucide-react";
import {
  computeGlassStyle,
  type GlassConfig,
} from "@/components/homepage-hero";
import {
  GlassConfigEditor,
  ImageFieldWithUpload,
} from "./hero-studio-utils";
import {
  type BannerSlideDesign,
  type BannerSlideOverlay,
  type SlideLayoutType,
  type SlideHeightType,
  getDefaultSlideDesign,
  computeOverlayStyle,
} from "@/types/banner-design";

export type CarouselSlideDesignEditorProps = {
  banner: {
    id: string;
    title: string;
    subtitle: string | null;
    media_path?: string;
    alt_text?: string | null;
    button_label?: string | null;
    button_href?: string | null;
  };
  design: BannerSlideDesign;
  onChange: (updated: BannerSlideDesign) => void;
  onSave: () => Promise<void> | void;
  onClose: () => void;
  isSaving?: boolean;
};

export default function CarouselSlideDesignEditor({
  banner,
  design: rawDesign,
  onChange,
  onSave,
  onClose,
  isSaving = false,
}: CarouselSlideDesignEditorProps) {
  const defaults = getDefaultSlideDesign(banner);
  const design: BannerSlideDesign = {
    ...defaults,
    ...(rawDesign || {}),
    overlay: { ...defaults.overlay, ...(rawDesign?.overlay || {}) } as BannerSlideOverlay,
    badge: {
      ...defaults.badge,
      ...(rawDesign?.badge || {}),
      glass: { ...defaults.badge.glass, ...(rawDesign?.badge?.glass || {}) },
    },
    heading: {
      ...defaults.heading,
      ...(rawDesign?.heading || {}),
      glass: { ...defaults.heading.glass, ...(rawDesign?.heading?.glass || {}) },
    },
    description: {
      ...defaults.description,
      ...(rawDesign?.description || {}),
      glass: { ...defaults.description.glass, ...(rawDesign?.description?.glass || {}) },
    },
    ctaGroup: {
      ...defaults.ctaGroup,
      ...(rawDesign?.ctaGroup || {}),
      glass: { ...defaults.ctaGroup.glass, ...(rawDesign?.ctaGroup?.glass || {}) },
    },
  };
  const [activeTab, setActiveTab] = useState<"layout" | "text" | "glass" | "image">("layout");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [activeGlassSection, setActiveGlassSection] = useState<"badge" | "heading" | "desc" | "cta">("heading");

  // Helpers to patch design state
  const patchDesign = (patch: Partial<BannerSlideDesign>) => {
    onChange({ ...design, ...patch });
  };

  const patchBadge = (patch: Partial<BannerSlideDesign["badge"]>) => {
    onChange({ ...design, badge: { ...design.badge, ...patch } });
  };

  const patchBadgeGlass = (patch: Partial<GlassConfig>) => {
    onChange({
      ...design,
      badge: { ...design.badge, glass: { ...design.badge.glass, ...patch } },
    });
  };

  const patchHeading = (patch: Partial<BannerSlideDesign["heading"]>) => {
    onChange({ ...design, heading: { ...design.heading, ...patch } });
  };

  const patchHeadingGlass = (patch: Partial<GlassConfig>) => {
    onChange({
      ...design,
      heading: { ...design.heading, glass: { ...design.heading.glass, ...patch } },
    });
  };

  const patchDescription = (patch: Partial<BannerSlideDesign["description"]>) => {
    onChange({ ...design, description: { ...design.description, ...patch } });
  };

  const patchDescriptionGlass = (patch: Partial<GlassConfig>) => {
    onChange({
      ...design,
      description: {
        ...design.description,
        glass: { ...design.description.glass, ...patch },
      },
    });
  };

  const patchCta = (patch: Partial<BannerSlideDesign["ctaGroup"]>) => {
    onChange({ ...design, ctaGroup: { ...design.ctaGroup, ...patch } });
  };

  const patchCtaGlass = (patch: Partial<GlassConfig>) => {
    onChange({
      ...design,
      ctaGroup: { ...design.ctaGroup, glass: { ...design.ctaGroup.glass, ...patch } },
    });
  };

  const patchImage = (patch: Partial<BannerSlideDesign["image"]>) => {
    onChange({ ...design, image: { ...design.image, ...patch } });
  };

  const patchOverlay = (patch: Partial<BannerSlideOverlay>) => {
    const currentOverlay: BannerSlideOverlay = design.overlay || {
      enabled: false,
      color: "#000000",
      opacity: 0,
      direction: "to-r",
    };
    onChange({
      ...design,
      overlay: { ...currentOverlay, ...patch },
    });
  };

  const resetToDefault = () => {
    if (window.confirm("Reset this slide design to default recommended values?")) {
      onChange(getDefaultSlideDesign(banner));
    }
  };

  // Preview computed styles
  const previewBadgeGlassStyle = computeGlassStyle(design.badge?.glass);
  const previewHeadingGlassStyle = computeGlassStyle(design.heading?.glass);
  const previewDescGlassStyle = computeGlassStyle(design.description?.glass);
  const previewCtaGlassStyle = computeGlassStyle(design.ctaGroup?.glass);
  const previewOverlayStyle = computeOverlayStyle(design.overlay);

  // Determine effective preview image URL
  const effectiveImageUrl =
    previewDevice === "mobile" && design.image.mobileUrl
      ? design.image.mobileUrl
      : design.image.desktopUrl ||
        (banner.media_path
          ? banner.media_path.startsWith("http") || banner.media_path.startsWith("/")
            ? banner.media_path
            : `https://jxveftfkpmzevjimxzce.supabase.co/storage/v1/object/public/banner-media/${banner.media_path.replace(/^\/+/, "").replace(/^banner-media\//, "")}`
          : "/images/compact-atta-chakki.jpeg");

  // Compute preview width class
  const previewFrameWidth =
    previewDevice === "mobile"
      ? "w-[390px]"
      : previewDevice === "tablet"
      ? "w-[768px]"
      : "w-full max-w-[1100px]";

  // Layout calculations for preview
  const isOverlayLayout =
    design.layout === "full-overlay" || design.layout === "centered-overlay";
  const isCentered =
    design.layout === "centered-overlay" || design.horizontalAlign === "center";
  const isImageLeft = design.direction === "image-left";

  // Grid columns for split layouts
  const getGridColsClass = () => {
    if (previewDevice === "mobile" || isOverlayLayout) return "grid-cols-1";
    switch (design.layout) {
      case "split-50-50":
        return "md:grid-cols-2";
      case "split-70-30":
        return isImageLeft ? "md:grid-cols-[30%_70%]" : "md:grid-cols-[70%_30%]";
      case "split-40-60":
        return isImageLeft ? "md:grid-cols-[60%_40%]" : "md:grid-cols-[40%_60%]";
      case "split-30-70":
        return isImageLeft ? "md:grid-cols-[70%_30%]" : "md:grid-cols-[30%_70%]";
      case "split-60-40":
      default:
        return isImageLeft ? "md:grid-cols-[40%_60%]" : "md:grid-cols-[60%_40%]";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/80 p-3 sm:p-6 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-6xl max-h-[92vh] flex flex-col rounded-3xl border border-stone-200 bg-white shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between border-b border-stone-200 bg-[#fbf9f5] px-6 py-4.5 gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#bd2031]/10 text-[#bd2031]">
                <Sparkles size={12} />
                <span>Carousel Slide Design Studio</span>
              </span>
              <span className="text-stone-300">•</span>
              <span className="text-xs font-semibold text-stone-500 truncate max-w-xs sm:max-w-md">
                Slide: &ldquo;{banner.title}&rdquo;
              </span>
            </div>
            <h2 className="text-lg font-bold text-stone-900 mt-0.5">
              Customize Layout, Typography &amp; Frosted Glass
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetToDefault}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-600 border border-stone-300 rounded-xl hover:bg-stone-100 transition"
              title="Reset slide to recommended default"
            >
              <RotateCcw size={13} />
              <span className="hidden sm:inline">Reset Defaults</span>
            </button>
            <button
              type="button"
              onClick={() => void onSave()}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#bd2031] rounded-xl hover:bg-[#a51928] transition shadow-xs disabled:opacity-50"
            >
              {isSaving ? <LoaderCircle size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{isSaving ? "Saving Live…" : "Save Design"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-stone-400 hover:text-stone-700 rounded-xl hover:bg-stone-100 transition"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* ===================================================================
              LIVE INTERACTIVE PREVIEW
             =================================================================== */}
          <div className="rounded-2xl border border-stone-200 bg-stone-950 overflow-hidden shadow-lg">
            {/* Preview Toolbar */}
            <div className="flex flex-wrap items-center justify-between border-b border-stone-800 bg-stone-900/90 px-4 py-2.5 gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider text-stone-300">
                  Slide Preview · {design.layout} ({design.direction})
                </span>
              </div>

              <div className="flex items-center gap-1 bg-stone-800 p-0.5 rounded-lg border border-stone-700/60">
                <button
                  type="button"
                  onClick={() => setPreviewDevice("desktop")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                    previewDevice === "desktop"
                      ? "bg-stone-950 text-white shadow-xs"
                      : "text-stone-400 hover:text-white"
                  }`}
                >
                  <Monitor size={12} />
                  <span>Desktop (1440px)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice("tablet")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                    previewDevice === "tablet"
                      ? "bg-stone-950 text-white shadow-xs"
                      : "text-stone-400 hover:text-white"
                  }`}
                >
                  <Tablet size={12} />
                  <span>Tablet (768px)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice("mobile")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                    previewDevice === "mobile"
                      ? "bg-stone-950 text-white shadow-xs"
                      : "text-stone-400 hover:text-white"
                  }`}
                >
                  <Smartphone size={12} />
                  <span>Mobile (390px)</span>
                </button>
              </div>
            </div>

            {/* Preview Canvas */}
            <div className="p-4 sm:p-6 bg-stone-900/60 overflow-x-auto flex justify-center">
              <div
                className={`transition-all duration-300 rounded-2xl overflow-hidden border border-stone-800 shadow-2xl relative ${previewFrameWidth}`}
                style={{
                  backgroundColor: design.backgroundColor || "#fdfbf7",
                  minHeight: previewDevice === "mobile" ? "380px" : "440px",
                }}
              >
                {/* Overlay Mode Canvas */}
                {isOverlayLayout ? (
                  <div
                    className={`relative min-h-[440px] flex flex-col p-6 sm:p-12 overflow-hidden w-full ${
                      design.verticalAlign === "top"
                        ? "justify-start pt-8 pb-4"
                        : design.verticalAlign === "bottom"
                        ? "justify-end pb-8 pt-4"
                        : "justify-center py-8"
                    }`}
                  >
                    <div className="absolute inset-0 z-0">
                      <Image
                        src={effectiveImageUrl}
                        alt={design.image.altText || banner.title}
                        fill
                        unoptimized
                        className="w-full h-full"
                        style={{
                          objectFit: design.image.imageFit || "cover",
                          objectPosition: design.image.focalPoint || "center",
                        }}
                      />
                      {previewOverlayStyle && (
                        <div
                          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
                          style={previewOverlayStyle}
                        />
                      )}
                    </div>

                    <div
                      className={`relative z-10 flex flex-col space-y-3.5 ${
                        isCentered
                          ? "items-center text-center mx-auto"
                          : design.horizontalAlign === "right"
                          ? "items-end text-right ml-auto"
                          : "items-start text-left mr-auto"
                      } ${
                        design.contentMaxWidth === "narrow"
                          ? "max-w-md"
                          : design.contentMaxWidth === "wide"
                          ? "max-w-2xl"
                          : design.contentMaxWidth === "extra-wide"
                          ? "max-w-3xl"
                          : design.contentMaxWidth === "full"
                          ? "max-w-full"
                          : "max-w-xl"
                      }`}
                    >
                      {/* Badge */}
                      {design.badge.isVisible && design.badge.text && (
                        <div style={previewBadgeGlassStyle}>
                          <span
                            className="font-bold tracking-widest text-[10px] uppercase"
                            style={{ color: design.badge.color || "#bd2031" }}
                          >
                            {design.badge.text}
                          </span>
                        </div>
                      )}

                      {/* Heading */}
                      {design.heading.isVisible && (
                        <div style={previewHeadingGlassStyle}>
                          <h3
                            className="font-display font-bold leading-tight"
                            style={{
                              color: design.heading.color || "#141211",
                              fontSize:
                                previewDevice === "mobile"
                                  ? "1.45rem"
                                  : design.heading.fontSize === "6xl"
                                  ? "2.4rem"
                                  : design.heading.fontSize === "5xl"
                                  ? "2.1rem"
                                  : "1.85rem",
                              lineHeight: design.heading.lineHeight || "1.15",
                              textAlign:
                                design.heading.alignment ||
                                (isCentered ? "center" : design.horizontalAlign || "left"),
                            }}
                          >
                            <span>{design.heading.text || banner.title}</span>
                            {design.heading.line2 && (
                              <span className="block text-[#bd2031] font-medium italic mt-0.5">
                                {design.heading.line2}
                              </span>
                            )}
                          </h3>
                        </div>
                      )}

                      {/* Description */}
                      {design.description.isVisible && (
                        <div style={previewDescGlassStyle}>
                          <p
                            className="text-xs sm:text-sm leading-relaxed"
                            style={{
                              color: design.description.color || "#57534e",
                              maxWidth: design.description.maxWidth || "32rem",
                              textAlign:
                                design.description.alignment ||
                                (isCentered ? "center" : design.horizontalAlign || "left"),
                            }}
                          >
                            {design.description.text || banner.subtitle}
                          </p>
                        </div>
                      )}

                      {/* CTAs */}
                      {design.ctaGroup.isVisible && (
                        <div style={previewCtaGlassStyle} className="pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {design.ctaGroup.primaryText && (
                              <span
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold shadow-xs"
                                style={{
                                  backgroundColor: design.ctaGroup.primaryBgColor || "#bd2031",
                                  color: design.ctaGroup.primaryTextColor || "#ffffff",
                                }}
                              >
                                <span>{design.ctaGroup.primaryText}</span>
                                <ArrowRight size={13} />
                              </span>
                            )}
                            {design.ctaGroup.secondaryText && (
                              <span
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border"
                                style={{
                                  backgroundColor: design.ctaGroup.secondaryBgColor || "#ffffff",
                                  color: design.ctaGroup.secondaryTextColor || "#141211",
                                  borderColor: "#d9d2c7",
                                }}
                              >
                                <span>{design.ctaGroup.secondaryText}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Split Layout Canvas */
                  <div
                    className={`grid gap-6 items-center p-6 sm:p-10 ${getGridColsClass()}`}
                  >
                    {/* Text Column */}
                    <div
                      className={`space-y-3.5 z-10 ${
                        previewDevice === "mobile"
                          ? "order-1 text-center items-center flex flex-col"
                          : isImageLeft
                          ? "order-2"
                          : "order-1"
                      }`}
                    >
                      {/* Badge */}
                      {design.badge.isVisible && design.badge.text && (
                        <div style={previewBadgeGlassStyle}>
                          <span
                            className="font-bold tracking-widest text-[10px] uppercase"
                            style={{ color: design.badge.color || "#bd2031" }}
                          >
                            {design.badge.text}
                          </span>
                        </div>
                      )}

                      {/* Heading */}
                      {design.heading.isVisible && (
                        <div style={previewHeadingGlassStyle}>
                          <h3
                            className="font-display font-bold leading-tight"
                            style={{
                              color: design.heading.color || "#141211",
                              fontSize:
                                previewDevice === "mobile"
                                  ? "1.45rem"
                                  : design.heading.fontSize === "6xl"
                                  ? "2.4rem"
                                  : design.heading.fontSize === "5xl"
                                  ? "2.1rem"
                                  : "1.85rem",
                              lineHeight: design.heading.lineHeight || "1.15",
                            }}
                          >
                            <span>{design.heading.text || banner.title}</span>
                            {design.heading.line2 && (
                              <span className="block text-[#bd2031] font-medium italic">
                                {design.heading.line2}
                              </span>
                            )}
                          </h3>
                        </div>
                      )}

                      {/* Description */}
                      {design.description.isVisible && (
                        <div style={previewDescGlassStyle}>
                          <p
                            className="text-xs sm:text-sm leading-relaxed"
                            style={{
                              color: design.description.color || "#57534e",
                              maxWidth: design.description.maxWidth || "32rem",
                            }}
                          >
                            {design.description.text || banner.subtitle}
                          </p>
                        </div>
                      )}

                      {/* CTAs */}
                      {design.ctaGroup.isVisible && (
                        <div style={previewCtaGlassStyle} className="pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {design.ctaGroup.primaryText && (
                              <span
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold shadow-xs"
                                style={{
                                  backgroundColor: design.ctaGroup.primaryBgColor || "#bd2031",
                                  color: design.ctaGroup.primaryTextColor || "#ffffff",
                                }}
                              >
                                <span>{design.ctaGroup.primaryText}</span>
                                <ArrowRight size={13} />
                              </span>
                            )}
                            {design.ctaGroup.secondaryText && (
                              <span
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border"
                                style={{
                                  backgroundColor: design.ctaGroup.secondaryBgColor || "#ffffff",
                                  color: design.ctaGroup.secondaryTextColor || "#141211",
                                  borderColor: "#d9d2c7",
                                }}
                              >
                                <span>{design.ctaGroup.secondaryText}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Image Column */}
                    <div
                      className={`relative flex items-center justify-center ${
                        previewDevice === "mobile"
                          ? "order-2 mt-4"
                          : isImageLeft
                          ? "order-1"
                          : "order-2"
                      }`}
                    >
                      {design.image.pedestalGlow && (
                        <div
                          className="absolute bottom-2 w-3/4 h-8 rounded-full blur-xl pointer-events-none"
                          style={{
                            background:
                              "radial-gradient(circle, rgba(189,32,49,0.3) 0%, rgba(217,184,143,0.35) 45%, rgba(0,0,0,0.15) 80%, transparent 100%)",
                          }}
                        />
                      )}
                      <div className={`relative w-56 h-56 sm:w-72 sm:h-72 drop-shadow-md ${
                        design.image.floatingAnimation ? "transition-transform hover:-translate-y-1" : ""
                      }`}>
                        <Image
                          src={effectiveImageUrl}
                          alt={design.image.altText || banner.title}
                          fill
                          unoptimized
                          className="w-full h-full"
                          style={{
                            objectFit: design.image.imageFit || "contain",
                            objectPosition: design.image.focalPoint || "center",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ===================================================================
              STUDIO SUB-TABS NAVIGATION
             =================================================================== */}
          <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab("layout")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "layout"
                  ? "bg-stone-900 text-white shadow-xs"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              <SlidersHorizontal size={14} />
              <span>1. Layout &amp; Geometry</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("text")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "text"
                  ? "bg-stone-900 text-white shadow-xs"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              <Type size={14} />
              <span>2. Text &amp; Typography</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("glass")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "glass"
                  ? "bg-stone-900 text-white shadow-xs"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              <Sparkles size={14} className="text-amber-400" />
              <span>3. Individual Glass Effects</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("image")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === "image"
                  ? "bg-stone-900 text-white shadow-xs"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              <ImageIcon size={14} />
              <span>4. Image &amp; Responsive Design</span>
            </button>
          </div>

          {/* ===================================================================
              TAB 1: LAYOUT & GEOMETRY
             =================================================================== */}
          {activeTab === "layout" && (
            <div className="space-y-6">
              {/* Layout Compositions */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-700">
                  Slide Layout Composition
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    {
                      id: "full-overlay",
                      label: "Full Background Image",
                      badge: "Full-Bleed Banner",
                      desc: "The entire image fills the full banner. All text and buttons float on top with glass containers.",
                      isHighlight: true,
                    },
                    {
                      id: "centered-overlay",
                      label: "Centered Overlay",
                      badge: "Hero Centerpiece",
                      desc: "Full-bleed background with centered text and hero card.",
                      isHighlight: true,
                    },
                    {
                      id: "split-50-50",
                      label: "50/50 Balanced Split",
                      badge: "50/50",
                      desc: "Equal half screen balance between message and appliance.",
                    },
                    {
                      id: "split-60-40",
                      label: "60/40 Split",
                      badge: "60/40",
                      desc: "60% text column and 40% domestic appliance column.",
                    },
                    {
                      id: "split-70-30",
                      label: "70/30 Split",
                      badge: "70/30",
                      desc: "Wide editorial typography with compact appliance column.",
                    },
                    {
                      id: "split-40-60",
                      label: "40/60 Product Split",
                      badge: "40/60",
                      desc: "40% text and 60% prominent appliance presentation.",
                    },
                    {
                      id: "split-30-70",
                      label: "30/70 Showcase Split",
                      badge: "30/70",
                      desc: "Compact text with 70% hero appliance display.",
                    },
                  ].map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => patchDesign({ layout: l.id as SlideLayoutType })}
                      className={`p-3.5 rounded-2xl border text-left transition flex flex-col justify-between ${
                        design.layout === l.id
                          ? "border-[#bd2031] bg-red-50/60 shadow-xs ring-1 ring-[#bd2031]/30"
                          : "border-stone-200 bg-white hover:border-stone-300"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-stone-900">{l.label}</span>
                          {design.layout === l.id && (
                            <span className="w-2 h-2 rounded-full bg-[#bd2031] shrink-0" />
                          )}
                        </div>
                        {l.badge && (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-stone-100 text-stone-600">
                            {l.badge}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-stone-500 mt-2 leading-relaxed">{l.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Direction & Height Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Direction (for Split Layouts) */}
                <div className="space-y-2 p-4 rounded-2xl border border-stone-200 bg-stone-50">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-700">
                      Split Content Arrangement
                    </label>
                    <span className="text-[10px] text-stone-400 font-medium">Split layouts only</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => patchDesign({ direction: "text-left" })}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition text-center ${
                        design.direction === "text-left"
                          ? "border-[#bd2031] bg-white text-[#bd2031] shadow-2xs"
                          : "border-stone-200 bg-stone-100 text-stone-600"
                      }`}
                    >
                      Text Left · Image Right
                    </button>
                    <button
                      type="button"
                      onClick={() => patchDesign({ direction: "image-left" })}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition text-center ${
                        design.direction === "image-left"
                          ? "border-[#bd2031] bg-white text-[#bd2031] shadow-2xs"
                          : "border-stone-200 bg-stone-100 text-stone-600"
                      }`}
                    >
                      Image Left · Text Right
                    </button>
                  </div>
                </div>

                {/* Banner Height */}
                <div className="space-y-2 p-4 rounded-2xl border border-stone-200 bg-stone-50">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-700">
                    Slide Vertical Height
                  </label>
                  <select
                    value={design.height}
                    onChange={(e) =>
                      patchDesign({ height: e.target.value as SlideHeightType })
                    }
                    className="w-full mt-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#bd2031]"
                  >
                    <option value="compact">Compact (440px - 480px)</option>
                    <option value="default">Default Standard (540px - 600px)</option>
                    <option value="tall">Tall Architectural (680px - 740px)</option>
                    <option value="screen">Full Screen (100vh viewport)</option>
                    <option value="custom">Custom Height (px)</option>
                  </select>
                  {design.height === "custom" && (
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-stone-500">Height:</span>
                      <input
                        type="number"
                        min="300"
                        max="1000"
                        value={design.customHeightPx || 580}
                        onChange={(e) =>
                          patchDesign({ customHeightPx: Number(e.target.value) })
                        }
                        className="w-24 rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs"
                      />
                      <span className="text-xs text-stone-500">px</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Complete Positioning Controls: Horizontal, Vertical, Max Width */}
              <div className="p-4.5 rounded-2xl border border-stone-200 bg-stone-50 space-y-4">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-800 block">
                  Text &amp; Glass Container Positioning
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Horizontal Alignment */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-stone-600 block">
                      Horizontal Position
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {(["left", "center", "right"] as const).map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => patchDesign({ horizontalAlign: pos })}
                          className={`py-2 rounded-xl border text-xs font-bold capitalize transition ${
                            design.horizontalAlign === pos
                              ? "border-[#bd2031] bg-white text-[#bd2031] shadow-2xs"
                              : "border-stone-200 bg-stone-100 text-stone-600 hover:bg-stone-200"
                          }`}
                        >
                          {pos}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Vertical Alignment */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-stone-600 block">
                      Vertical Position
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {(["top", "center", "bottom"] as const).map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => patchDesign({ verticalAlign: pos })}
                          className={`py-2 rounded-xl border text-xs font-bold capitalize transition ${
                            design.verticalAlign === pos
                              ? "border-[#bd2031] bg-white text-[#bd2031] shadow-2xs"
                              : "border-stone-200 bg-stone-100 text-stone-600 hover:bg-stone-200"
                          }`}
                        >
                          {pos === "center" ? "Middle" : pos}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Max Width */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-stone-600 block">
                      Content Maximum Width
                    </label>
                    <select
                      value={design.contentMaxWidth}
                      onChange={(e) =>
                        patchDesign({
                          contentMaxWidth: e.target.value as BannerSlideDesign["contentMaxWidth"],
                        })
                      }
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold"
                    >
                      <option value="narrow">Narrow (Centered 2xl / 36rem)</option>
                      <option value="standard">Standard (Balanced 4xl / 44rem)</option>
                      <option value="wide">Wide Editorial (6xl / 56rem)</option>
                      <option value="extra-wide">Extra Wide (7xl / 72rem)</option>
                      <option value="full">Full Canvas Width (100%)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Background Image Overlay Controls (Optional) */}
              <div className="p-4.5 rounded-2xl border border-stone-200 bg-stone-50 space-y-4">
                <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-800 block">
                      Background Image Overlay (Optional)
                    </span>
                    <span className="text-[11px] text-stone-500">
                      Set opacity to 0% to keep the image 100% clear. Or use a gradient to protect text readability.
                    </span>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={design.overlay?.enabled ?? false}
                      onChange={(e) => patchOverlay({ enabled: e.target.checked })}
                      className="rounded accent-[#bd2031] w-4 h-4"
                    />
                    <span>Enable Overlay</span>
                  </label>
                </div>

                {design.overlay?.enabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                    {/* Overlay Color */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-stone-600">Overlay Tint Color</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={design.overlay.color || "#000000"}
                          onChange={(e) => patchOverlay({ color: e.target.value })}
                          className="w-8 h-8 rounded-lg cursor-pointer border border-stone-300"
                        />
                        <input
                          type="text"
                          value={design.overlay.color || "#000000"}
                          onChange={(e) => patchOverlay({ color: e.target.value })}
                          className="flex-1 rounded-xl border border-stone-300 bg-white px-2 py-1.5 text-xs font-mono"
                        />
                      </div>
                    </div>

                    {/* Overlay Opacity Slider */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-stone-600">Overlay Opacity</label>
                        <span className="text-xs font-bold text-[#bd2031]">
                          {Math.round((design.overlay.opacity ?? 0) * 100)}%
                          {(design.overlay.opacity ?? 0) === 0 ? " (Clear Image)" : ""}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={design.overlay.opacity ?? 0}
                        onChange={(e) => patchOverlay({ opacity: parseFloat(e.target.value) })}
                        className="w-full accent-[#bd2031]"
                      />
                      <span className="text-[10px] text-stone-400 block">
                        Slide to 0% for a completely untouched, crystal-clear background image.
                      </span>
                    </div>

                    {/* Gradient Direction */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-stone-600">Gradient Direction</label>
                      <select
                        value={design.overlay.direction || "to-r"}
                        onChange={(e) =>
                          patchOverlay({
                            direction: e.target.value as BannerSlideOverlay["direction"],
                          })
                        }
                        className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <option value="to-r">Left to Right (Protects Left Text)</option>
                        <option value="to-l">Right to Left (Protects Right Text)</option>
                        <option value="to-t">Bottom to Top</option>
                        <option value="to-b">Top to Bottom</option>
                        <option value="radial">Radial Center to Edges</option>
                        <option value="solid">Solid Uniform Overlay</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Background Color Fallback */}
              <div className="space-y-1.5 p-3.5 rounded-2xl border border-stone-200 bg-stone-50">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-700">
                  Background Color Fallback
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={design.backgroundColor || "#fdfbf7"}
                    onChange={(e) => patchDesign({ backgroundColor: e.target.value })}
                    className="w-8 h-8 rounded-lg cursor-pointer border border-stone-300"
                  />
                  <input
                    type="text"
                    value={design.backgroundColor || "#fdfbf7"}
                    onChange={(e) => patchDesign({ backgroundColor: e.target.value })}
                    className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================
              TAB 2: TEXT & TYPOGRAPHY
             =================================================================== */}
          {activeTab === "text" && (
            <div className="space-y-6">
              {/* Badge Section */}
              <div className="p-4.5 rounded-2xl border border-stone-200 bg-white space-y-3">
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-800">
                      Announcement Badge / Eyebrow
                    </span>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-stone-600">
                    <input
                      type="checkbox"
                      checked={design.badge.isVisible}
                      onChange={(e) => patchBadge({ isVisible: e.target.checked })}
                      className="rounded accent-[#bd2031]"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">Badge Text</label>
                    <input
                      type="text"
                      value={design.badge.text}
                      onChange={(e) => patchBadge({ text: e.target.value })}
                      placeholder="e.g. FRESHNESS • CONVENIENCE • HEALTH"
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">Text Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={design.badge.color || "#bd2031"}
                        onChange={(e) => patchBadge({ color: e.target.value })}
                        className="w-7 h-7 rounded-lg cursor-pointer border"
                      />
                      <input
                        type="text"
                        value={design.badge.color || "#bd2031"}
                        onChange={(e) => patchBadge({ color: e.target.value })}
                        className="flex-1 rounded-xl border border-stone-300 px-2 py-1.5 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Heading Section */}
              <div className="p-4.5 rounded-2xl border border-stone-200 bg-white space-y-3">
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-800">
                    Headline / Title
                  </span>
                  <label className="flex items-center gap-2 text-xs font-semibold text-stone-600">
                    <input
                      type="checkbox"
                      checked={design.heading.isVisible}
                      onChange={(e) => patchHeading({ isVisible: e.target.checked })}
                      className="rounded accent-[#bd2031]"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">Main Heading Line 1</label>
                    <input
                      type="text"
                      value={design.heading.text}
                      onChange={(e) => patchHeading({ text: e.target.value })}
                      placeholder="e.g. Fresh flour. Feels like home."
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">
                      Line 2 / Accent Tag (Optional)
                    </label>
                    <input
                      type="text"
                      value={design.heading.line2 || ""}
                      onChange={(e) => patchHeading({ line2: e.target.value })}
                      placeholder="e.g. Pure stone milled goodness"
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">Font Size</label>
                    <select
                      value={design.heading.fontSize}
                      onChange={(e) =>
                        patchHeading({
                          fontSize: e.target.value as BannerSlideDesign["heading"]["fontSize"],
                        })
                      }
                      className="w-full rounded-xl border border-stone-300 px-2 py-1.5 text-xs font-semibold"
                    >
                      <option value="2xl">2xl (Compact)</option>
                      <option value="3xl">3xl (Medium)</option>
                      <option value="4xl">4xl (Standard Hero)</option>
                      <option value="5xl">5xl (Large Statement)</option>
                      <option value="6xl">6xl (Extra Bold)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">Font Weight</label>
                    <select
                      value={design.heading.fontWeight}
                      onChange={(e) =>
                        patchHeading({
                          fontWeight: e.target.value as BannerSlideDesign["heading"]["fontWeight"],
                        })
                      }
                      className="w-full rounded-xl border border-stone-300 px-2 py-1.5 text-xs font-semibold"
                    >
                      <option value="normal">Normal (400)</option>
                      <option value="medium">Medium (500)</option>
                      <option value="semibold">Semibold (600)</option>
                      <option value="bold">Bold (700)</option>
                      <option value="extrabold">Extra Bold (800)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">Line Height</label>
                    <select
                      value={design.heading.lineHeight}
                      onChange={(e) => patchHeading({ lineHeight: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 px-2 py-1.5 text-xs font-semibold"
                    >
                      <option value="1.1">1.1 (Tight)</option>
                      <option value="1.15">1.15 (Standard)</option>
                      <option value="1.25">1.25 (Relaxed)</option>
                      <option value="1.4">1.4 (Spacious)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">Alignment</label>
                    <div className="grid grid-cols-3 gap-1">
                      {(["left", "center", "right"] as const).map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => patchHeading({ alignment: a })}
                          className={`py-1.5 rounded-lg border text-[11px] font-semibold capitalize transition ${
                            design.heading.alignment === a
                              ? "border-[#bd2031] bg-red-50 text-[#bd2031]"
                              : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                          }`}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">Text Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={design.heading.color || "#141211"}
                        onChange={(e) => patchHeading({ color: e.target.value })}
                        className="w-7 h-7 rounded-lg cursor-pointer border"
                      />
                      <input
                        type="text"
                        value={design.heading.color || "#141211"}
                        onChange={(e) => patchHeading({ color: e.target.value })}
                        className="flex-1 rounded-xl border border-stone-300 px-2 py-1 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Description Section */}
              <div className="p-4.5 rounded-2xl border border-stone-200 bg-white space-y-3">
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-800">
                    Subtitle / Description
                  </span>
                  <label className="flex items-center gap-2 text-xs font-semibold text-stone-600">
                    <input
                      type="checkbox"
                      checked={design.description.isVisible}
                      onChange={(e) => patchDescription({ isVisible: e.target.checked })}
                      className="rounded accent-[#bd2031]"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-stone-600">Description Text</label>
                  <textarea
                    rows={2}
                    value={design.description.text}
                    onChange={(e) => patchDescription({ text: e.target.value })}
                    placeholder="e.g. Bring the goodness of freshly milled flour into your everyday kitchen."
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">Font Size</label>
                    <select
                      value={design.description.fontSize}
                      onChange={(e) =>
                        patchDescription({
                          fontSize: e.target
                            .value as BannerSlideDesign["description"]["fontSize"],
                        })
                      }
                      className="w-full rounded-xl border border-stone-300 px-2 py-1.5 text-xs font-semibold"
                    >
                      <option value="xs">Extra Small (xs)</option>
                      <option value="sm">Small (sm)</option>
                      <option value="base">Base (Standard)</option>
                      <option value="lg">Large (lg)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">Max Width</label>
                    <select
                      value={design.description.maxWidth}
                      onChange={(e) => patchDescription({ maxWidth: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 px-2 py-1.5 text-xs font-semibold"
                    >
                      <option value="26rem">Compact (26rem)</option>
                      <option value="32rem">Standard (32rem)</option>
                      <option value="38rem">Wide (38rem)</option>
                      <option value="100%">Full Width (100%)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">Line Height</label>
                    <select
                      value={design.description.lineHeight}
                      onChange={(e) => patchDescription({ lineHeight: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 px-2 py-1.5 text-xs font-semibold"
                    >
                      <option value="1.4">1.4 (Compact)</option>
                      <option value="1.6">1.6 (Standard)</option>
                      <option value="1.8">1.8 (Spacious)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">Alignment</label>
                    <div className="grid grid-cols-3 gap-1">
                      {(["left", "center", "right"] as const).map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => patchDescription({ alignment: a })}
                          className={`py-1.5 rounded-lg border text-[11px] font-semibold capitalize transition ${
                            design.description.alignment === a
                              ? "border-[#bd2031] bg-red-50 text-[#bd2031]"
                              : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                          }`}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-stone-600">Text Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={design.description.color || "#57534e"}
                        onChange={(e) => patchDescription({ color: e.target.value })}
                        className="w-7 h-7 rounded-lg cursor-pointer border"
                      />
                      <input
                        type="text"
                        value={design.description.color || "#57534e"}
                        onChange={(e) => patchDescription({ color: e.target.value })}
                        className="flex-1 rounded-xl border border-stone-300 px-2 py-1 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Call to Action Group */}
              <div className="p-4.5 rounded-2xl border border-stone-200 bg-white space-y-3">
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-800">
                    Call To Action Buttons (CTAs)
                  </span>
                  <label className="flex items-center gap-2 text-xs font-semibold text-stone-600">
                    <input
                      type="checkbox"
                      checked={design.ctaGroup.isVisible}
                      onChange={(e) => patchCta({ isVisible: e.target.checked })}
                      className="rounded accent-[#bd2031]"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Primary CTA */}
                  <div className="space-y-2 p-3.5 rounded-xl border border-stone-200 bg-stone-50">
                    <span className="text-[11px] font-bold text-stone-700">Primary CTA Button</span>
                    <input
                      type="text"
                      value={design.ctaGroup.primaryText}
                      onChange={(e) => patchCta({ primaryText: e.target.value })}
                      placeholder="e.g. Shop Atta Chakki"
                      className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={design.ctaGroup.primaryUrl}
                      onChange={(e) => patchCta({ primaryUrl: e.target.value })}
                      placeholder="/products"
                      className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-mono"
                    />
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[11px] text-stone-500">Button Color:</span>
                      <input
                        type="color"
                        value={design.ctaGroup.primaryBgColor || "#bd2031"}
                        onChange={(e) => patchCta({ primaryBgColor: e.target.value })}
                        className="w-6 h-6 rounded-md cursor-pointer border"
                      />
                    </div>
                  </div>

                  {/* Secondary CTA */}
                  <div className="space-y-2 p-3.5 rounded-xl border border-stone-200 bg-stone-50">
                    <span className="text-[11px] font-bold text-stone-700">Secondary CTA Button</span>
                    <input
                      type="text"
                      value={design.ctaGroup.secondaryText}
                      onChange={(e) => patchCta({ secondaryText: e.target.value })}
                      placeholder="e.g. Why CALVIN"
                      className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={design.ctaGroup.secondaryUrl}
                      onChange={(e) => patchCta({ secondaryUrl: e.target.value })}
                      placeholder="/#why-calvin"
                      className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-mono"
                    />
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[11px] text-stone-500">Button Color:</span>
                      <input
                        type="color"
                        value={design.ctaGroup.secondaryBgColor || "#ffffff"}
                        onChange={(e) => patchCta({ secondaryBgColor: e.target.value })}
                        className="w-6 h-6 rounded-md cursor-pointer border"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================
              TAB 3: INDIVIDUAL GLASS EFFECTS (Crucial Requirement)
             =================================================================== */}
          {activeTab === "glass" && (
            <div className="space-y-5">
              <div className="p-3.5 rounded-2xl border border-amber-200 bg-amber-50/70 text-xs text-amber-900 leading-relaxed">
                <strong>Individual Frosted-Glass Containers:</strong> Each text element on this slide has its own independent glass container. Never a single sheet over the whole photo—giving you clean, high-contrast readability without hiding the appliance background!
              </div>

              {/* Sub-selector tabs for individual elements */}
              <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 pb-2">
                {[
                  { id: "badge", label: "1. Badge Container" },
                  { id: "heading", label: "2. Heading Container" },
                  { id: "desc", label: "3. Description Container" },
                  { id: "cta", label: "4. CTA Action Group Container" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveGlassSection(s.id as typeof activeGlassSection)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      activeGlassSection === s.id
                        ? "bg-[#bd2031] text-white shadow-xs"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Glass editor per section */}
              {activeGlassSection === "badge" && (
                <GlassConfigEditor
                  title="Badge Frosted-Glass Container"
                  subtitle="Independent frosted-glass pod behind the announcement badge"
                  config={design.badge.glass}
                  onChange={patchBadgeGlass}
                />
              )}

              {activeGlassSection === "heading" && (
                <GlassConfigEditor
                  title="Heading Frosted-Glass Container"
                  subtitle="Independent frosted-glass pod behind the slide headline"
                  config={design.heading.glass}
                  onChange={patchHeadingGlass}
                />
              )}

              {activeGlassSection === "desc" && (
                <GlassConfigEditor
                  title="Description Frosted-Glass Container"
                  subtitle="Independent frosted-glass pod behind the description text"
                  config={design.description.glass}
                  onChange={patchDescriptionGlass}
                />
              )}

              {activeGlassSection === "cta" && (
                <GlassConfigEditor
                  title="CTA Action Group Frosted-Glass Container"
                  subtitle="Independent frosted-glass pod behind the CTA buttons"
                  config={design.ctaGroup.glass}
                  onChange={patchCtaGlass}
                />
              )}
            </div>
          )}

          {/* ===================================================================
              TAB 4: IMAGE & RESPONSIVE DESIGN
             =================================================================== */}
          {activeTab === "image" && (
            <div className="space-y-6">
              {/* Desktop Image Field */}
              <ImageFieldWithUpload
                label="Desktop Image (Primary Slide Media)"
                value={design.image.desktopUrl || ""}
                onChange={(url) => patchImage({ desktopUrl: url })}
                altValue={design.image.altText}
                onAltChange={(alt) => patchImage({ altText: alt })}
                presets={[
                  { label: "Original Banner", url: effectiveImageUrl },
                  { label: "Compact Chakki", url: "/images/compact-atta-chakki.jpeg" },
                  { label: "Kitchen Lifestyle", url: "/images/hero-lifestyle-kitchen.jpeg" },
                ]}
              />

              {/* Mobile Image Field (Optional replacement) */}
              <ImageFieldWithUpload
                label="Mobile Image (Optional Mobile Override)"
                value={design.image.mobileUrl || ""}
                onChange={(url) => patchImage({ mobileUrl: url })}
                altValue={design.image.altText}
                presets={[
                  { label: "Compact Chakki", url: "/images/compact-atta-chakki.jpeg" },
                ]}
              />

              {/* Image Fit & Focal Point */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2 p-4 rounded-2xl border border-stone-200 bg-stone-50">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-700">
                    Banner Media Fit (Images & Video)
                  </label>
                  <p className="text-[11px] text-stone-500">
                    Applies to uploaded images and videos on desktop and mobile. &ldquo;Contain&rdquo; shows the full media; &ldquo;Cover&rdquo; fills the banner and crops edges when needed.
                  </p>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => patchImage({ imageFit: "contain" })}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition text-center ${
                        design.image.imageFit === "contain"
                          ? "border-[#bd2031] bg-white text-[#bd2031] shadow-2xs"
                          : "border-stone-200 bg-stone-100 text-stone-600"
                      }`}
                    >
                      Contain (Uncropped)
                    </button>
                    <button
                      type="button"
                      onClick={() => patchImage({ imageFit: "cover" })}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition text-center ${
                        design.image.imageFit === "cover"
                          ? "border-[#bd2031] bg-white text-[#bd2031] shadow-2xs"
                          : "border-stone-200 bg-stone-100 text-stone-600"
                      }`}
                    >
                      Cover (Fill Container)
                    </button>
                  </div>
                </div>

                <div className="space-y-2 p-4 rounded-2xl border border-stone-200 bg-stone-50">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-700">
                    Focal Point / Object Alignment
                  </label>
                  <select
                    value={design.image.focalPoint || "center"}
                    onChange={(e) =>
                      patchImage({
                        focalPoint: e.target.value as BannerSlideDesign["image"]["focalPoint"],
                      })
                    }
                    className="w-full mt-2 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="center">Center Center</option>
                    <option value="top">Top Center</option>
                    <option value="bottom">Bottom Center</option>
                    <option value="left">Left Center</option>
                    <option value="right">Right Center</option>
                  </select>
                </div>
              </div>

              {/* Staging Effects */}
              <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50 space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-700">
                  Appliance Staging Visual Effects
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex items-center gap-3 p-3 rounded-xl bg-white border border-stone-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={design.image.floatingAnimation !== false}
                      onChange={(e) => patchImage({ floatingAnimation: e.target.checked })}
                      className="rounded accent-[#bd2031] w-4 h-4"
                    />
                    <div>
                      <span className="text-xs font-bold text-stone-900 block">
                        Subtle Floating Motion
                      </span>
                      <span className="text-[11px] text-stone-500">
                        Gentle vertical breathing animation
                      </span>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 rounded-xl bg-white border border-stone-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={design.image.pedestalGlow !== false}
                      onChange={(e) => patchImage({ pedestalGlow: e.target.checked })}
                      className="rounded accent-[#bd2031] w-4 h-4"
                    />
                    <div>
                      <span className="text-xs font-bold text-stone-900 block">
                        Pedestal Shadow &amp; Warm Glow
                      </span>
                      <span className="text-[11px] text-stone-500">
                        Radial ground gradient beneath appliance
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <footer className="flex items-center justify-between border-t border-stone-200 bg-[#fbf9f5] px-6 py-4 shrink-0">
          <span className="text-xs text-stone-500">
            Changes apply to slide &ldquo;{banner.title}&rdquo; only and will not affect other slides.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-stone-600 rounded-xl hover:bg-stone-200 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void onSave()}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#bd2031] rounded-xl hover:bg-[#a51928] transition shadow-xs disabled:opacity-50"
            >
              {isSaving ? <LoaderCircle size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{isSaving ? "Saving Live…" : "Save Design"}</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
