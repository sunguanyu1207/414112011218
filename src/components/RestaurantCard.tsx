"use client";

import Link from "next/link";
import { ExternalLink, Heart, MapPin, Navigation, Star } from "lucide-react";
import { formatDistance } from "@/lib/geo";
import { getOpeningStatus } from "@/lib/hours";
import type { Restaurant } from "@/types/restaurant";
import { RestaurantImage } from "./RestaurantImage";
import { StatusBadge } from "./StatusBadge";

interface RestaurantCardProps {
  restaurant: Restaurant;
  isSelected: boolean;
  isLiked: boolean;
  distanceMeters?: number | null;
  onSelect: (restaurant: Restaurant) => void;
  onToggleLike: (id: string) => void;
}

export function RestaurantCard({
  restaurant,
  isSelected,
  isLiked,
  distanceMeters,
  onSelect,
  onToggleLike,
}: RestaurantCardProps) {
  const status = getOpeningStatus(restaurant.openingHours);

  return (
    <article
      onClick={() => onSelect(restaurant)}
      className={`group relative flex gap-3.5 rounded-2xl border p-3 transition-all cursor-pointer ${
        isSelected
          ? "border-orange-500 bg-orange-50/40 shadow-md ring-2 ring-orange-500/20"
          : "border-stone-200/90 bg-white hover:border-orange-300 hover:shadow-sm"
      }`}
    >
      {/* 餐廳縮圖 */}
      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-28 sm:w-28">
        <RestaurantImage
          src={restaurant.imageUrl}
          alt={restaurant.name}
          cuisine={restaurant.cuisine}
          className="h-full w-full transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute left-1.5 top-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
          {restaurant.priceTier}
        </span>
      </div>

      {/* 右側資訊 */}
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-orange-700">
                <span>{restaurant.zone}</span>
                <span className="text-stone-300">•</span>
                <span className="text-stone-500">{restaurant.cuisine}</span>
              </div>
              <h3 className="mt-0.5 truncate text-base font-bold text-stone-900 group-hover:text-orange-700">
                {restaurant.name}
              </h3>
            </div>

            {/* 免登入按讚 */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleLike(restaurant.id);
              }}
              aria-label={isLiked ? "取消喜歡" : "喜歡這間餐廳"}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium transition cursor-pointer ${
                isLiked
                  ? "border-rose-200 bg-rose-50 text-rose-600"
                  : "border-stone-200 bg-white text-stone-500 hover:border-rose-200 hover:text-rose-500"
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isLiked ? "fill-rose-500 text-rose-500" : ""}`} />
              <span>{restaurant.likesCount}</span>
            </button>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <StatusBadge status={status} compact />
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-stone-700">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {restaurant.avgRating > 0 ? restaurant.avgRating.toFixed(1) : "新店"}
              <span className="font-normal text-stone-400">({restaurant.reviewsCount})</span>
            </span>
            {distanceMeters != null && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                <Navigation className="h-2.5 w-2.5" />
                {formatDistance(distanceMeters)}
              </span>
            )}
          </div>

          <p className="mt-1.5 line-clamp-1 text-xs text-stone-500">
            {restaurant.signatureDishes.slice(0, 3).join(" · ")}
          </p>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 pt-1 border-t border-stone-100">
          <span className="flex min-w-0 items-center gap-1 text-[11px] text-stone-400 truncate">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{restaurant.address.replace("高雄市楠梓區", "")}</span>
          </span>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={restaurant.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-200 transition"
            >
              <span>導航</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <Link
              href={`/restaurants/${restaurant.slug}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center rounded-lg bg-orange-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-orange-700 transition"
            >
              詳情
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
