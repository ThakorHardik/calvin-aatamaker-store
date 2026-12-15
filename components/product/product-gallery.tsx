"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Package,
  X,
  ZoomIn,
} from "lucide-react";

interface GalleryImage {
  id: string;
  url: string;
  alt: string;
}

interface ProductGalleryProps {
  images: GalleryImage[];
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isZooming, setIsZooming] = useState(false);
  const [zoomCoords, setZoomCoords] = useState({ x: 50, y: 50 });
  const [imgError, setImgError] = useState<Record<string, boolean>>({});
  const [imgLoaded, setImgLoaded] = useState<Record<string, boolean>>({});

  const imageContainerRef = useRef<HTMLDivElement>(null);
  const candidateImage = images[selectedIndex] ?? null;
  const currentImage =
    candidateImage && !imgError[candidateImage.id]
      ? candidateImage
      : images.find((img) => !imgError[img.id]) ?? null;

  // Handle Mouse Move for Loupe / Zoom
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageContainerRef.current) return;
    const rect = imageContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomCoords({ x, y });
  }, []);

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (!isLightboxOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsLightboxOpen(false);
      } else if (e.key === "ArrowLeft") {
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
      } else if (e.key === "ArrowRight") {
        setSelectedIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLightboxOpen, images.length]);

  return (
    <div className="space-y-4">
      {/* Main Image Stage */}
      <div
        ref={imageContainerRef}
        onMouseEnter={() => setIsZooming(true)}
        onMouseLeave={() => setIsZooming(false)}
        onMouseMove={handleMouseMove}
        className="group relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-[#FBF8F4] p-6 sm:p-10 cursor-crosshair transition duration-300"
      >
        {currentImage ? (
          <>
            {!imgLoaded[currentImage.id] && (
              <div className="absolute inset-6 rounded-xl bg-[#EFE8DE] animate-pulse" aria-hidden="true" />
            )}
            <Image
              key={currentImage.id}
              src={currentImage.url}
              alt={currentImage.alt || productName}
              width={900}
              height={900}
              priority
              unoptimized
              onLoad={() =>
                setImgLoaded((prev) => ({ ...prev, [currentImage.id]: true }))
              }
              onError={() =>
                setImgError((prev) => ({ ...prev, [currentImage.id]: true }))
              }
              className={`h-full w-full object-contain transition-transform duration-200 select-none ${
                isZooming ? "scale-125" : "scale-100"
              }`}
              style={
                isZooming
                  ? {
                      transformOrigin: `${zoomCoords.x}% ${zoomCoords.y}%`,
                    }
                  : undefined
              }
            />

            {/* Subtle Zoom Hint Pill */}
            <div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-stone-700 shadow-xs backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity">
              <ZoomIn size={12} className="text-red-700" />
              Hover to zoom
            </div>

            {/* Expand / Lightbox Trigger */}
            <button
              type="button"
              onClick={() => setIsLightboxOpen(true)}
              className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-stone-700 shadow-xs backdrop-blur-xs hover:bg-stone-900 hover:text-white transition"
              title="Expand full screen"
            >
              <Maximize2 size={15} />
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center text-stone-300 p-8 text-center">
            <Package size={56} className="text-stone-300" />
            <p className="mt-3 text-sm font-medium text-stone-500">
              Product image unavailable
            </p>
          </div>
        )}
      </div>

      {/* Thumbnails Navigation Strip */}
      {images.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto pb-2 pt-1 scrollbar-thin">
          {images.map((img, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={img.id}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-[#FBF8F4] p-1.5 transition-all duration-200 ${
                  isSelected
                    ? "border-[#C82026] ring-2 ring-[#C82026]/20 shadow-xs"
                    : "border-[#E5DDD0] hover:border-[#C82026]/50 opacity-75 hover:opacity-100"
                }`}
                title={img.alt || `View angle ${idx + 1}`}
              >
                {!imgError[img.id] ? (
                  <Image
                    src={img.url}
                    alt={img.alt || `Product thumbnail ${idx + 1}`}
                    width={100}
                    height={100}
                    unoptimized
                    loading="lazy"
                    onError={() =>
                      setImgError((prev) => ({ ...prev, [img.id]: true }))
                    }
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <Package size={20} className="text-stone-300" />
                )}

                {isSelected && (
                  <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-red-700" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Full-Screen Lightbox Modal */}
      {isLightboxOpen && currentImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 sm:p-8">
          {/* Close button */}
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition"
            title="Close (Esc)"
          >
            <X size={22} />
          </button>

          {/* Left Arrow */}
          {images.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setSelectedIndex((prev) =>
                  prev > 0 ? prev - 1 : images.length - 1
                )
              }
              className="absolute left-4 top-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition"
              title="Previous (Left Arrow)"
            >
              <ChevronLeft size={24} />
            </button>
          )}

          {/* Lightbox High-Res Image */}
          <div className="relative flex max-h-[85vh] max-w-[85vw] items-center justify-center">
            <Image
              src={currentImage.url}
              alt={currentImage.alt || productName}
              width={1400}
              height={1400}
              unoptimized
              className="max-h-[85vh] max-w-[85vw] object-contain select-none"
            />
          </div>

          {/* Right Arrow */}
          {images.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setSelectedIndex((prev) =>
                  prev < images.length - 1 ? prev + 1 : 0
                )
              }
              className="absolute right-4 top-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition"
              title="Next (Right Arrow)"
            >
              <ChevronRight size={24} />
            </button>
          )}

          {/* Lightbox Thumbnails bar */}
          {images.length > 1 && (
            <div className="absolute bottom-6 flex items-center gap-2 rounded-2xl bg-black/50 p-2 backdrop-blur-xs">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`h-12 w-12 overflow-hidden rounded-lg border transition ${
                    idx === selectedIndex
                      ? "border-red-500 scale-105"
                      : "border-white/20 opacity-60 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={img.url}
                    alt={img.alt || "Thumbnail"}
                    width={48}
                    height={48}
                    unoptimized
                    className="h-full w-full object-contain bg-white/5"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
