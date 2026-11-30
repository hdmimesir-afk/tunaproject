"use client";

import { useState } from "react";
import { MUTED } from "@/components/ui/tokens";

/** Kolom kata sandi dengan tombol lihat/sembunyiin. */
export function SandiIn(p: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [lihat, setLihat] = useState(false);
  return (
    <div className="relative">
      <input
        {...p}
        type={lihat ? "text" : "password"}
        className="h-11 w-full rounded-2xl border border-[#E2E4EA] bg-white pl-3.5 pr-12 text-[14px] outline-none transition focus:border-[#00171F] focus:ring-3 focus:ring-[#00171F]/10"
      />
      <button
        type="button"
        onClick={() => setLihat((v) => !v)}
        /* Labelnya sengaja nggak pakai kata "kata sandi" biar nggak ketuker sama kolomnya (getByLabel di tes e2e). */
        aria-label={lihat ? "Sembunyiin isian" : "Tampilin isian"}
        aria-pressed={lihat}
        className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl transition hover:bg-[#F1F3F7]"
        style={{ color: MUTED }}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {lihat && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  );
}
