"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  Clock,
  Dices,
  ExternalLink,
  List,
  LocateFixed,
  Map as MapIcon,
  PlusCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { formatDistance, getDistanceMeters, NANZIH_CENTER, ZONE_CENTERS } from "@/lib/geo";
import { getOpeningStatus, getTaipeiClock } from "@/lib/hours";
import { useLikedIds } from "@/lib/use-liked-ids";
import {
  CONTEXT_TAGS,
  CUISINE_CATEGORIES,
  NANZIH_ZONES,
  PRICE_TIERS,
  PRICE_TIER_LABELS,
  type ContextTag,
  type CuisineCategory,
  type FilterState,
  type NanzihZone,
  type PriceTier,
  type Restaurant,
} from "@/types/restaurant";
import { AuthButton } from "./AuthButton";
import { RandomPickerModal } from "./RandomPickerModal";
import { RestaurantCard } from "./RestaurantCard";
import { RestaurantImage } from "./RestaurantImage";
import { StatusBadge } from "./StatusBadge";
import { SubmitRestaurantModal } from "./SubmitRestaurantModal";

const NanzihMap = dynamic(
  () => import("./NanzihMap").then((mod) => mod.NanzihMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-stone-100 text-sm text-stone-500">
        載入楠梓探索地圖中...
      </div>
    ),
  }
);

const DEFAULT_FILTERS: FilterState = {
  query: "",
  zone: "全部",
  cuisine: "全部",
  priceTier: "全部",
  tags: [],
  onlyOpen: false,
  sortBy: "recommended",
};

interface FoodExplorerProps {
  initialRestaurants: Restaurant[];
  isDemoMode: boolean;
}

export function FoodExplorer({ initialRestaurants, isDemoMode }: FoodExplorerProps) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>(initialRestaurants);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialRestaurants[0]?.id ?? null
  );
  const { likedIds, setLikedId } = useLikedIds();
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<"idle" | "locating" | "error">("idle");
  const [gpsErrorMsg, setGpsErrorMsg] = useState<string | null>(null);
  const [focusCenter, setFocusCenter] = useState<[number, number] | null>(null);
  const [taipeiTimeStr, setTaipeiTimeStr] = useState<string>(() => getTaipeiClock().formattedTime);
  const [randomPick, setRandomPick] = useState<Restaurant | null>(null);
  const [isRandomOpen, setIsRandomOpen] = useState(false);
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [dismissDemoBanner, setDismissDemoBanner] = useState(false);

  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // 定時更新台灣時間
  useEffect(() => {
    const interval = setInterval(() => {
      setTaipeiTimeStr(getTaipeiClock().formattedTime);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const distanceMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!userLocation) return map;
    for (const r of restaurants) {
      map.set(r.id, getDistanceMeters(userLocation.lat, userLocation.lng, r.lat, r.lng));
    }
    return map;
  }, [restaurants, userLocation]);

  const filteredRestaurants = useMemo(() => {
    const q = filters.query.trim().toLowerCase();

    const matched = restaurants.filter((r) => {
      if (filters.zone !== "全部" && r.zone !== filters.zone) return false;
      if (filters.cuisine !== "全部" && r.cuisine !== filters.cuisine) return false;
      if (filters.priceTier !== "全部" && r.priceTier !== filters.priceTier) return false;

      if (filters.tags.length > 0) {
        const hasAllTags = filters.tags.every((tag) => r.tags.includes(tag));
        if (!hasAllTags) return false;
      }

      if (filters.onlyOpen && !getOpeningStatus(r.openingHours).isOpenNow) {
        return false;
      }

      if (q) {
        const haystack = [
          r.name,
          r.zone,
          r.cuisine,
          r.address,
          r.description,
          ...r.signatureDishes,
          ...r.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...matched];
    sorted.sort((a, b) => {
      if (filters.sortBy === "distance" && userLocation) {
        return (distanceMap.get(a.id) ?? Infinity) - (distanceMap.get(b.id) ?? Infinity);
      }
      if (filters.sortBy === "rating") {
        return b.avgRating - a.avgRating || b.reviewsCount - a.reviewsCount;
      }
      if (filters.sortBy === "likes") {
        return b.likesCount - a.likesCount;
      }
      // recommended: 營業中優先 -> 喜歡數 + 評分權重
      const aOpen = getOpeningStatus(a.openingHours).isOpenNow ? 1 : 0;
      const bOpen = getOpeningStatus(b.openingHours).isOpenNow ? 1 : 0;
      if (aOpen !== bOpen) return bOpen - aOpen;
      return b.likesCount + b.avgRating * 10 - (a.likesCount + a.avgRating * 10);
    });

    return sorted;
  }, [restaurants, filters, userLocation, distanceMap]);

  // 找不到任何結果時的「放寬條件」救援名單
  const fallbackSuggestions = useMemo(() => {
    if (filteredRestaurants.length > 0) return [];
    const sameZone =
      filters.zone !== "全部"
        ? restaurants.filter((r) => r.zone === filters.zone)
        : restaurants;
    const pool = sameZone.length > 0 ? sameZone : restaurants;
    return [...pool]
      .sort((a, b) => {
        const aOpen = getOpeningStatus(a.openingHours).isOpenNow ? 1 : 0;
        const bOpen = getOpeningStatus(b.openingHours).isOpenNow ? 1 : 0;
        if (aOpen !== bOpen) return bOpen - aOpen;
        return b.likesCount - a.likesCount;
      })
      .slice(0, 3);
  }, [filteredRestaurants.length, filters.zone, restaurants]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.cuisine !== "全部") count++;
    if (filters.priceTier !== "全部") count++;
    count += filters.tags.length;
    return count;
  }, [filters]);

  const selectedRestaurant = useMemo(
    () => restaurants.find((r) => r.id === selectedId) ?? null,
    [restaurants, selectedId]
  );

  const handleZoneSelect = (zone: NanzihZone | "全部") => {
    setFilters((prev) => ({ ...prev, zone }));
    if (zone === "全部") {
      setFocusCenter(NANZIH_CENTER);
    } else if (ZONE_CENTERS[zone]) {
      setFocusCenter(ZONE_CENTERS[zone]);
    }
  };

  const handleTagToggle = (tag: ContextTag) => {
    setFilters((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter((t) => t !== tag)
        : [...prev.tags, tag],
    }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setFocusCenter(NANZIH_CENTER);
  };

  const handleRequestGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus("error");
      setGpsErrorMsg("此瀏覽器不支援 GPS 定位");
      return;
    }

    setGpsStatus("locating");
    setGpsErrorMsg(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setGpsStatus("idle");
        setFilters((prev) => ({ ...prev, sortBy: "distance" }));
        setFocusCenter([coords.lat, coords.lng]);
      },
      () => {
        setGpsStatus("error");
        setGpsErrorMsg("未取得定位權限，請確認瀏覽器位置授權");
        setTimeout(() => setGpsErrorMsg(null), 4000);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleToggleLike = useCallback(
    async (id: string) => {
      const alreadyLiked = likedIds.includes(id);
      const delta = alreadyLiked ? -1 : 1;

      setLikedId(id, !alreadyLiked);

      // 樂觀更新數字
      setRestaurants((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, likesCount: Math.max(0, r.likesCount + delta) } : r
        )
      );

      try {
        const res = await fetch(`/api/restaurants/${id}/like`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ delta }),
        });
        if (res.ok) {
          const data = await res.json();
          if (typeof data.likesCount === "number" && !data.demo) {
            setRestaurants((prev) =>
              prev.map((r) => (r.id === id ? { ...r, likesCount: data.likesCount } : r))
            );
          }
        }
      } catch {
        // 保留樂觀更新，不干擾使用者
      }
    },
    [likedIds, setLikedId]
  );

  const handleSelectRestaurant = useCallback((restaurant: Restaurant) => {
    setSelectedId(restaurant.id);
    const cardEl = cardRefs.current[restaurant.id];
    if (cardEl) {
      cardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, []);

  const handlePickRandom = () => {
    const pool =
      filteredRestaurants.length > 0 ? filteredRestaurants : restaurants;
    if (pool.length === 0) return;

    let candidates = pool;
    if (pool.length > 1 && randomPick) {
      candidates = pool.filter((r) => r.id !== randomPick.id);
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    setRandomPick(chosen);
    setSelectedId(chosen.id);
    setIsRandomOpen(true);
  };

  return (
    <div className="flex min-h-screen lg:h-screen lg:overflow-hidden flex-col bg-[#FAF8F5]">
      {/* 頂部導覽列 */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-sm">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-extrabold tracking-tight text-stone-900 sm:text-lg">
                  楠梓食光地圖
                </h1>
                <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                  <Clock className="h-3 w-3 text-orange-600" />
                  台灣時間 {taipeiTimeStr}
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-stone-500">
                高雄市楠梓區專屬 · 即時營業過濾 &amp; 選擇困難抽卡
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handlePickRandom}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-600 to-amber-600 px-3 py-1.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:from-orange-700 hover:to-amber-700 transition cursor-pointer"
            >
              <Dices className="h-4 w-4" />
              <span className="hidden xs:inline sm:inline">隨機選一間</span>
              <span className="xs:hidden sm:hidden">抽一間</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSubmitOpen(true)}
              className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100 transition cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span className="hidden md:inline">推薦新店</span>
            </button>

            <AuthButton onAuthChange={setAuthUser} compact />
          </div>
        </div>

        {/* 搜尋與核心篩選列 */}
        <div className="border-t border-stone-100 bg-white/90 px-3 py-2.5 sm:px-5">
          <div className="mx-auto max-w-[1600px] space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {/* 關鍵字搜尋 */}
              <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={filters.query}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, query: e.target.value }))
                  }
                  placeholder="搜尋店名、招牌菜、路名..."
                  className="w-full rounded-full border border-stone-200 bg-stone-50 py-1.5 pl-9 pr-8 text-xs sm:text-sm text-stone-800 placeholder:text-stone-400 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
                {filters.query && (
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, query: "" }))}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* 只看營業中 */}
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({ ...prev, onlyOpen: !prev.onlyOpen }))
                }
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  filters.onlyOpen
                    ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                    : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    filters.onlyOpen ? "bg-emerald-500 animate-pulse" : "bg-stone-300"
                  }`}
                />
                只看營業中
              </button>

              {/* GPS 定位距離排序 */}
              <button
                type="button"
                onClick={handleRequestGps}
                disabled={gpsStatus === "locating"}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  userLocation
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                }`}
              >
                <LocateFixed className="h-3.5 w-3.5" />
                {gpsStatus === "locating"
                  ? "定位中..."
                  : userLocation
                    ? "已定位・依距離"
                    : "離我最近"}
              </button>

              {/* 展開更多篩選（菜系、價位、情境標籤） */}
              <button
                type="button"
                onClick={() => setShowMoreFilters((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  showMoreFilters || activeFilterCount > 0
                    ? "border-orange-400 bg-orange-50 text-orange-800"
                    : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>進階篩選</span>
                {activeFilterCount > 0 && (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-orange-600 text-[10px] text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {/* 排序選單 */}
              <select
                value={filters.sortBy}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    sortBy: e.target.value as FilterState["sortBy"],
                  }))
                }
                aria-label="排序方式"
                className="ml-auto rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 focus:border-orange-500 focus:outline-none"
              >
                <option value="recommended">綜合推薦</option>
                <option value="rating">評分最高</option>
                <option value="likes">最多喜歡</option>
                {userLocation && <option value="distance">距離最近</option>}
              </select>
            </div>

            {gpsErrorMsg && (
              <p className="text-xs font-medium text-rose-600">{gpsErrorMsg}</p>
            )}

            {/* 四大生活圈快速切換 */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(["全部", ...NANZIH_ZONES] as const).map((zone) => {
                const active = filters.zone === zone;
                return (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => handleZoneSelect(zone)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "bg-stone-900 text-white"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    {zone === "全部" ? "楠梓全區" : zone}
                  </button>
                );
              })}
            </div>

            {/* 進階篩選面板 */}
            {showMoreFilters && (
              <div className="rounded-2xl border border-stone-200 bg-stone-50/80 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-stone-500 w-12 shrink-0">
                    價位帶
                  </span>
                  {(["全部", ...PRICE_TIERS] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          priceTier: tier as PriceTier | "全部",
                        }))
                      }
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                        filters.priceTier === tier
                          ? "border-orange-500 bg-orange-600 text-white"
                          : "border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                      }`}
                    >
                      {tier === "全部"
                        ? "不限"
                        : `${tier} (${PRICE_TIER_LABELS[tier]})`}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-stone-500 w-12 shrink-0">
                    料理類
                  </span>
                  {(["全部", ...CUISINE_CATEGORIES] as const).map((cuisine) => (
                    <button
                      key={cuisine}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          cuisine: cuisine as CuisineCategory | "全部",
                        }))
                      }
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                        filters.cuisine === cuisine
                          ? "border-orange-500 bg-orange-600 text-white"
                          : "border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                      }`}
                    >
                      {cuisine}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-stone-500 w-12 shrink-0">
                    情境標籤
                  </span>
                  {CONTEXT_TAGS.map((tag) => {
                    const active = filters.tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleTagToggle(tag)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                          active
                            ? "border-amber-500 bg-amber-100 text-amber-900"
                            : "border-stone-200 bg-white text-stone-600 hover:bg-stone-100"
                        }`}
                      >
                        #{tag}
                      </button>
                    );
                  })}

                  {(activeFilterCount > 0 || filters.onlyOpen || filters.query || filters.zone !== "全部") && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-orange-700 hover:underline cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      重設全部
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 主內容區：桌機左列表右地圖 / 手機一鍵切換 */}
      <main className="relative flex-1 lg:grid lg:grid-cols-[460px_1fr] lg:overflow-hidden">
        {/* 左側餐廳列表 */}
        <section
          className={`${
            mobileView === "list" ? "block" : "hidden"
          } lg:block lg:h-full lg:overflow-y-auto border-r border-stone-200/80 bg-[#FAF8F5] p-3 sm:p-4 pb-24 lg:pb-6`}
        >
          {isDemoMode && !dismissDemoBanner && (
            <div className="mb-3 flex items-start justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900">
              <div>
                <span className="font-bold">本地展示模式：</span>
                目前載入 18 間高雄楠梓精選種子店家。填入 Supabase 環境變數後即可啟用雲端資料庫與 Google 登入留言。
              </div>
              <button
                type="button"
                onClick={() => setDismissDemoBanner(true)}
                className="shrink-0 text-amber-700 hover:text-amber-950 cursor-pointer"
                aria-label="關閉提示"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="mb-3 flex items-center justify-between text-xs text-stone-500 px-1">
            <span>
              找到 <strong className="text-stone-900">{filteredRestaurants.length}</strong> 間餐廳
              {filters.onlyOpen && "（目前營業中）"}
            </span>
            <span className="lg:hidden text-[11px] text-orange-700">
              點選卡片可查看詳情或切至地圖
            </span>
          </div>

          {filteredRestaurants.length > 0 ? (
            <div className="space-y-3">
              {filteredRestaurants.map((restaurant) => (
                <div
                  key={restaurant.id}
                  ref={(el) => {
                    cardRefs.current[restaurant.id] = el;
                  }}
                >
                  <RestaurantCard
                    restaurant={restaurant}
                    isSelected={restaurant.id === selectedId}
                    isLiked={likedIds.includes(restaurant.id)}
                    distanceMeters={distanceMap.get(restaurant.id) ?? null}
                    onSelect={handleSelectRestaurant}
                    onToggleLike={handleToggleLike}
                  />
                </div>
              ))}
            </div>
          ) : (
            /* 零結果防呆與放寬條件推薦 */
            <div className="space-y-4">
              <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-xs">
                <p className="text-base font-bold text-stone-900">
                  找不到完全符合條件的楠梓餐廳
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  目前的條件組合太嚴格囉！試試放寬部分標籤或一鍵清除條件。
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700 transition cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  一鍵清除所有篩選
                </button>
              </div>

              {fallbackSuggestions.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 px-1 text-xs font-bold text-stone-700">
                    <Sparkles className="h-3.5 w-3.5 text-orange-600" />
                    <span>為您放寬條件推薦這 {fallbackSuggestions.length} 間：</span>
                  </div>
                  {fallbackSuggestions.map((restaurant) => (
                    <RestaurantCard
                      key={restaurant.id}
                      restaurant={restaurant}
                      isSelected={restaurant.id === selectedId}
                      isLiked={likedIds.includes(restaurant.id)}
                      distanceMeters={distanceMap.get(restaurant.id) ?? null}
                      onSelect={handleSelectRestaurant}
                      onToggleLike={handleToggleLike}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* 右側互動地圖 */}
        <section
          className={`${
            mobileView === "map" ? "block h-[calc(100vh-148px)]" : "hidden"
          } lg:block lg:h-full relative`}
        >
          <NanzihMap
            restaurants={
              filteredRestaurants.length > 0 ? filteredRestaurants : fallbackSuggestions
            }
            selectedId={selectedId}
            onSelect={handleSelectRestaurant}
            userLocation={userLocation}
            focusCenter={focusCenter}
            isVisible={mobileView === "map"}
          />

          {/* 手機版地圖底部預覽卡片 */}
          {mobileView === "map" && selectedRestaurant && (
            <div className="lg:hidden absolute inset-x-3 bottom-20 z-20 rounded-2xl border border-stone-200 bg-white/95 p-3 shadow-xl backdrop-blur-md">
              <div className="flex gap-3">
                <div className="h-18 w-18 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                  <RestaurantImage
                    src={selectedRestaurant.imageUrl}
                    alt={selectedRestaurant.name}
                    cuisine={selectedRestaurant.cuisine}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-orange-700">
                        {selectedRestaurant.zone} · {selectedRestaurant.priceTier}
                      </p>
                      <h3 className="truncate text-sm font-bold text-stone-900">
                        {selectedRestaurant.name}
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-0.5 text-xs font-bold text-stone-800 shrink-0">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {selectedRestaurant.avgRating.toFixed(1)}
                    </span>
                  </div>

                  <div className="mt-1 flex items-center gap-2">
                    <StatusBadge
                      status={getOpeningStatus(selectedRestaurant.openingHours)}
                      compact
                    />
                    {distanceMap.get(selectedRestaurant.id) != null && (
                      <span className="text-[11px] font-medium text-blue-700">
                        {formatDistance(distanceMap.get(selectedRestaurant.id)!)}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <a
                      href={selectedRestaurant.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-stone-100 py-1.5 text-xs font-semibold text-stone-700"
                    >
                      <span>導航</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <Link
                      href={`/restaurants/${selectedRestaurant.slug}`}
                      className="inline-flex flex-1 items-center justify-center rounded-lg bg-orange-600 py-1.5 text-xs font-semibold text-white"
                    >
                      看詳情
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* 手機版：清單 / 地圖一鍵切換浮動按鈕 */}
      <div className="lg:hidden fixed bottom-5 left-1/2 -translate-x-1/2 z-30">
        <button
          type="button"
          onClick={() => setMobileView((v) => (v === "list" ? "map" : "list"))}
          className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-5 py-3 text-sm font-bold text-white shadow-xl hover:bg-stone-800 active:scale-95 transition cursor-pointer"
        >
          {mobileView === "list" ? (
            <>
              <MapIcon className="h-4 w-4 text-orange-400" />
              <span>切換地圖 ({filteredRestaurants.length})</span>
            </>
          ) : (
            <>
              <List className="h-4 w-4 text-orange-400" />
              <span>切換清單 ({filteredRestaurants.length})</span>
            </>
          )}
        </button>
      </div>

      {/* 隨機抽卡結果視窗 */}
      <RandomPickerModal
        isOpen={isRandomOpen}
        restaurant={randomPick}
        totalPoolCount={
          filteredRestaurants.length > 0 ? filteredRestaurants.length : restaurants.length
        }
        distanceMeters={randomPick ? distanceMap.get(randomPick.id) ?? null : null}
        onClose={() => setIsRandomOpen(false)}
        onPickAgain={handlePickRandom}
      />

      {/* 推薦新店投稿視窗 */}
      <SubmitRestaurantModal
        isOpen={isSubmitOpen}
        isLoggedIn={Boolean(authUser)}
        onClose={() => setIsSubmitOpen(false)}
      />
    </div>
  );
}
