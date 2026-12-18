"use client";

import { useState } from "react";
import type { CuisineCategory } from "@/types/restaurant";

const CUISINE_FALLBACK: Record<CuisineCategory, { emoji: string; gradient: string }> = {
  台式小吃: { emoji: "🍲", gradient: "from-amber-100 to-orange-200" },
  "麵食 / 便當": { emoji: "🍜", gradient: "from-orange-100 to-red-200" },
  日式料理: { emoji: "🍣", gradient: "from-rose-100 to-amber-100" },
  "韓式 / 異國": { emoji: "🥘", gradient: "from-red-100 to-orange-200" },
  "火鍋 / 燒烤": { emoji: "🔥", gradient: "from-orange-200 to-rose-200" },
  "早午餐 / 咖啡": { emoji: "☕", gradient: "from-stone-100 to-amber-200" },
  "宵夜 / 炸物": { emoji: "🍗", gradient: "from-yellow-100 to-amber-200" },
  "素食 / 輕食": { emoji: "🥗", gradient: "from-emerald-100 to-teal-200" },
};

interface RestaurantImageProps {
  src: string;
  alt: string;
  cuisine: CuisineCategory;
  className?: string;
}

export function RestaurantImage({ src, alt, cuisine, className = "" }: RestaurantImageProps) {
  const [failed, setFailed] = useState(false);
  const fallback = CUISINE_FALLBACK[cuisine] ?? {
    emoji: "🍽️",
    gradient: "from-orange-100 to-amber-200",
  };

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br ${fallback.gradient} text-stone-700 select-none ${className}`}
        aria-label={alt}
      >
        <span className="text-3xl leading-none">{fallback.emoji}</span>
        <span className="mt-1.5 text-[11px] font-medium opacity-75">{cuisine}</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
