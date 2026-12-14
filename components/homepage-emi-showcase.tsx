"use client";

import React from "react";
import styles from "./homepage-emi-showcase.module.css";

export type EmiBankItem = {
  id: string;
  name: string;
  logoUrl?: string;
  category?: string;
  status?:
    | "catalogue_only"
    | "pending_gateway"
    | "emi_supported"
    | "active"
    | "unavailable";
  isVisible?: boolean;
  sortOrder?: number;
  websiteUrl?: string;
};

const DEFAULT_EMI_BANKS: EmiBankItem[] = [
  {
    id: "sbi",
    name: "State Bank of India",
    category: "Public Sector Banks",
    status: "active",
    isVisible: true,
    sortOrder: 1,
  },
  {
    id: "amex",
    name: "American Express",
    logoUrl:
      "https://milanonline.in/wp-content/uploads/2026/08/American_Express-Logo.wine_-scaled.png",
    category: "Foreign Banks Operating in India",
    status: "active",
    isVisible: true,
    sortOrder: 2,
  },
  {
    id: "rbl",
    name: "RBL Bank",
    logoUrl: "https://milanonline.in/wp-content/uploads/2026/08/EBL.png",
    category: "Private Sector Banks",
    status: "active",
    isVisible: true,
    sortOrder: 3,
  },
  {
    id: "kotak",
    name: "Kotak Mahindra Bank",
    logoUrl: "https://milanonline.in/wp-content/uploads/2026/08/KOTAK.jpg",
    category: "Private Sector Banks",
    status: "active",
    isVisible: true,
    sortOrder: 4,
  },
  {
    id: "indusind",
    name: "IndusInd Bank",
    logoUrl: "https://milanonline.in/wp-content/uploads/2026/08/INDU.jpg",
    category: "Private Sector Banks",
    status: "active",
    isVisible: true,
    sortOrder: 5,
  },
  {
    id: "hsbc",
    name: "HSBC",
    logoUrl:
      "https://milanonline.in/wp-content/uploads/2026/08/HSBC-Logo-scaled.png",
    category: "Foreign Banks Operating in India",
    status: "active",
    isVisible: true,
    sortOrder: 6,
  },
];

interface HomepageEmiShowcaseProps {
  content?: Record<string, unknown>;
}

export default function HomepageEmiShowcase({
  content,
}: HomepageEmiShowcaseProps) {
  if (content && content.isEnabled === false) {
    return null;
  }

  const headline =
    typeof content?.headline === "string" && content.headline.trim().length > 0
      ? content.headline.trim()
      : "💳 No Cost EMI Available";

  const rawBanks = Array.isArray(content?.banks)
    ? (content.banks as EmiBankItem[])
    : DEFAULT_EMI_BANKS;

  const visibleBanks = rawBanks
    .filter((b) => b && b.isVisible !== false && b.status !== "unavailable")
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const displayBanks =
    visibleBanks.length > 0 ? visibleBanks : DEFAULT_EMI_BANKS;

  const loopedBanks = [...displayBanks, ...displayBanks];

  return (
    <section
      id="homepage-emi-showcase"
      data-section="emi_showcase"
      className="border-b border-[#EAE3D8] bg-white py-8 sm:py-10 overflow-x-hidden"
      aria-labelledby="emi-showcase-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2
          id="emi-showcase-heading"
          className="text-center text-lg sm:text-2xl font-bold tracking-tight text-[#141211] mb-6 sm:mb-7"
        >
          {headline}
        </h2>
      </div>

      <div
        className={styles.marqueeViewport}
        tabIndex={0}
        aria-label="No Cost EMI Partner Banks"
      >
        <div className={styles.marqueeTrack}>
          {loopedBanks.map((bank, idx) => (
            <div
              key={`${bank.id}-${idx}`}
              aria-hidden={idx >= displayBanks.length}
              className="flex shrink-0 items-center gap-3 rounded-2xl border border-[#E6E0D6] bg-white px-4 py-3 shadow-[0_4px_14px_rgba(20,18,17,0.04)] w-[185px] h-[84px] sm:w-[250px] sm:h-[108px]"
            >
              <div className="flex h-11 w-14 sm:h-14 sm:w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#FAF8F4] p-1.5">
                {bank.logoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={bank.logoUrl}
                    alt={bank.name}
                    className="h-full w-full object-contain"
                    loading="lazy"
                  />
                ) : (
                  <span className="text-xs sm:text-sm font-bold tracking-wider text-[#1E2420]">
                    {bank.name
                      .split(/\s+/)
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 4)
                      .toUpperCase()}
                  </span>
                )}
              </div>
              <span className="text-xs sm:text-sm font-semibold text-[#1E2420] leading-snug line-clamp-2">
                {bank.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
