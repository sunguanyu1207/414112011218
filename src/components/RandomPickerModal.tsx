"use client";

import Link from "next/link";
import { Dices, ExternalLink, MapPin, RefreshCw, Star, X } from "lucide-react";
import { formatDistance } from "@/lib/geo";
import { getOpeningStatus } from "@/lib/hours";
import type { Restaurant } from "@/types/restaurant";
import { RestaurantImage } from "./RestaurantImage";
import { StatusBadge } from "./StatusBadge";

interface RandomPickerModalProps {
  isOpen: boolean;
  restaurant: Restaurant | null;
  totalPoolCount: number;
  distanceMeters?: number | null;
  onClose: () => void;
  onPickAgain: () => void;
}

export function RandomPickerModal({
  isOpen,
  restaurant,
  totalPoolCount,
  distanceMeters,
  onClose,
  onPickAgain,
}: RandomPickerModalProps) {
  if (!isOpen || !restaurant) return null;

  const status = getOpeningStatus(restaurant.openingHours);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-100 bg-gradient-to-r from-orange-50 to-amber-50 px-5 py-3.5">
          <div className="flex items-center gap-2 text-orange-800">
            <Dices className="h-5 w-5 text-orange-600" />
            <div>
              <h2 className="text-sm font-bold">今天吃這間！隨機抽卡結果</h2>
              <p className="text-[11px] text-orange-700/80">
                從目前符合條件的 {totalPoolCount} 間餐廳抽出
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="rounded-full p-1.5 text-stone-500 hover:bg-white/80 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          <div className="relative h-44 w-full overflow-hidden rounded-2xl bg-stone-100">
            <RestaurantImage
              src={restaurant.imageUrl}
              alt={restaurant.name}
              cuisine={restaurant.cuisine}
              className="h-full w-full"
            />
            <div className="absolute left-3 top-3 flex items-center gap-1.5">
              <span className="rounded-full bg-black/65 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-xs">
                {restaurant.zone}
              </span>
              <span className="rounded-full bg-orange-600 px-2.5 py-1 text-xs font-bold text-white">
                {restaurant.priceTier}
              </span>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xl font-bold text-stone-900">{restaurant.name}</h3>
              <span className="inline-flex items-center gap-1 text-sm font-bold text-stone-800">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {restaurant.avgRating.toFixed(1)}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={status} showDetail />
              {distanceMeters != null && (
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                  距離 {formatDistance(distanceMeters)}
                </span>
              )}
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-stone-600">
              {restaurant.description}
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {restaurant.signatureDishes.map((dish) => (
                <span
                  key={dish}
                  className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-800"
                >
                  招牌：{dish}
                </span>
              ))}
            </div>

            <p className="mt-3 flex items-center gap-1 text-xs text-stone-500">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {restaurant.address}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onPickAgain}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              再抽一間
            </button>
            <a
              href={restaurant.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 transition"
            >
              <span>Google 導航</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          <Link
            href={`/restaurants/${restaurant.slug}`}
            className="mt-2.5 block w-full rounded-xl bg-stone-100 py-2.5 text-center text-xs font-semibold text-stone-700 hover:bg-stone-200 transition"
          >
            查看完整營業時間與在地評價 →
          </Link>
        </div>
      </div>
    </div>
  );
}
