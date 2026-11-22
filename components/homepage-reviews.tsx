"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";

export type CustomerReview = {
  id: string;
  name: string;
  location: string;
  rating: number;
  quote: string;
  verified: boolean;
};

interface HomepageReviewsProps {
  content?: Record<string, unknown>;
  reviews?: CustomerReview[];
}

export default function HomepageReviews({
  content,
  reviews = [],
}: HomepageReviewsProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Only display if verified customer reviews are provided from backend
  if (!reviews || reviews.length === 0) {
    return null;
  }

  const heading =
    typeof content?.heading === "string" && content.heading.trim().length > 0
      ? content.heading
      : "Customer Feedback";

  const current = reviews[currentIndex];

  function showPrev() {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : reviews.length - 1));
  }

  function showNext() {
    setCurrentIndex((prev) => (prev + 1) % reviews.length);
  }

  return (
    <section
      id="reviews"
      className="relative z-10 border-b border-[#EAE3D8] bg-white px-5 py-14 sm:py-20"
      aria-labelledby="reviews-heading"
    >
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 flex items-center justify-center gap-4 text-center">
          <span className="hidden h-px w-16 bg-[#BD2031]/40 sm:block sm:w-28" />
          <h2
            id="reviews-heading"
            className="font-display text-2xl font-bold tracking-tight text-[#141211] sm:text-3xl"
          >
            {heading}
          </h2>
          <span className="hidden h-px w-16 bg-[#BD2031]/40 sm:block sm:w-28" />
        </div>

        <div className="relative flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={showPrev}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D9D2C7] bg-white text-[#141211] shadow-2xs transition-all hover:border-[#BD2031] hover:text-[#BD2031]"
            aria-label="Previous review"
          >
            <ChevronLeft size={20} />
          </button>

          <div className="flex flex-1 flex-col items-center text-center px-4 sm:px-8">
            <p className="mt-4 font-editorial text-base italic leading-relaxed text-[#141211] sm:text-lg">
              &ldquo;{current.quote}&rdquo;
            </p>

            <p className="mt-3 text-xs font-bold text-[#5E5854] sm:text-sm">
              — {current.name}{current.location ? `, ${current.location}` : ""}
            </p>

            {current.rating > 0 && (
              <div className="mt-2 flex items-center gap-1 text-[#E5A93C]">
                {Array.from({ length: current.rating }).map((_, i) => (
                  <Star key={i} size={15} fill="currentColor" stroke="none" />
                ))}
              </div>
            )}

            {reviews.length > 1 && (
              <div className="mt-6 flex items-center gap-1.5">
                {reviews.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === currentIndex
                        ? "w-6 bg-[#BD2031]"
                        : "w-2 bg-[#D9D2C7]"
                    }`}
                    aria-label={`Go to review ${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={showNext}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D9D2C7] bg-white text-[#141211] shadow-2xs transition-all hover:border-[#BD2031] hover:text-[#BD2031]"
            aria-label="Next review"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </section>
  );
}
