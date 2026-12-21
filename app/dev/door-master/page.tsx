"use client";

import spec from "@/public/door-master/calvin-door-print-spec-v3.json";

export default function DoorMasterInspectionPage() {
  return (
    <div className="min-h-screen bg-[#111215] text-stone-100 p-6 sm:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C82026]">
            PHASE 1 — DOOR MASTER INSPECTION
          </span>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
            CALVIN Front Door Print Template
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-stone-400">
            Status: <span className="font-mono text-amber-400">{spec.measurementStatus}</span> ·
            Door Outer: <span className="font-mono text-white">{spec.doorOuterMm.width} × {spec.doorOuterMm.height} mm</span> ·
            Printable Area: <span className="font-mono text-emerald-400">{spec.printableAreaMm.width} × {spec.printableAreaMm.height} mm</span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* Annotated Print Template */}
          <div className="rounded-2xl border border-stone-800 bg-[#181A1F] p-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-stone-200">
              1. V3 Door Master (Refined Cubic Bézier Curves)
            </h2>
            <div className="flex justify-center bg-[#0D0E11] rounded-xl p-4">
              <img
                src="/door-master/calvin-door-master-v3.svg"
                alt="CALVIN Door Master V3 SVG"
                className="max-h-[560px] w-auto object-contain"
              />
            </div>
          </div>

          {/* Full Front Elevation (Top to Bottom Wheels) */}
          <div className="rounded-2xl border border-stone-800 bg-[#181A1F] p-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-stone-200">
              2. V3 Full Front Elevation (Top to Bottom Wheels)
            </h2>
            <div className="flex justify-center bg-[#0D0E11] rounded-xl p-4">
              <img
                src="/door-master/calvin-product-front-elevation-v3.svg"
                alt="CALVIN Product Front Elevation V3"
                className="max-h-[560px] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
