"use client";

import Image from "next/image";

type ProductCardGalleryImageProps = {
  images: string[];
  alt: string;
  className?: string;
  isCardHovered?: boolean;
};

/**
 * Shows the product's primary image by default and previews its second gallery
 * image while the product card is hovered. The parent card owns hover state.
 */
export function ProductCardGalleryImage({
  images,
  alt,
  className = "",
  isCardHovered = false,
}: ProductCardGalleryImageProps) {
  const validImages = images.filter((image) => typeof image === "string" && image.trim());
  const activeImage =
    isCardHovered && validImages.length > 1 ? validImages[1] : validImages[0];

  if (!activeImage) return null;

  return (
    <Image
      src={activeImage}
      alt={alt}
      fill
      unoptimized
      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
      className={"object-contain transition-opacity duration-300 " + className}
    />
  );
}
