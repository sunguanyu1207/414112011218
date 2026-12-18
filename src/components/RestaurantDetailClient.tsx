"use client";

import Link from "next/link";
import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  ArrowLeft,
  Check,
  Clock,
  ExternalLink,
  Heart,
  MapPin,
  MessageSquare,
  Phone,
  Share2,
  Star,
} from "lucide-react";
import {
  DAY_LABELS,
  formatSlotsText,
  getOpeningStatus,
  getTodayDayKey,
  ORDERED_DAY_KEYS,
} from "@/lib/hours";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { useLikedIds } from "@/lib/use-liked-ids";
import { PRICE_TIER_LABELS, type Restaurant, type Review } from "@/types/restaurant";
import { AuthButton } from "./AuthButton";
import { ReportIssueModal } from "./ReportIssueModal";
import { RestaurantImage } from "./RestaurantImage";
import { StatusBadge } from "./StatusBadge";

interface RestaurantDetailClientProps {
  restaurant: Restaurant;
  initialReviews: Review[];
  isDemoMode: boolean;
}

export function RestaurantDetailClient({
  restaurant,
  initialReviews,
  isDemoMode,
}: RestaurantDetailClientProps) {
  const { likedIds, setLikedId } = useLikedIds();
  const isLiked = likedIds.includes(restaurant.id);
  const [likesCount, setLikesCount] = useState(restaurant.likesCount);
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const status = getOpeningStatus(restaurant.openingHours);
  const todayKey = getTodayDayKey();
  const supabaseReady = isSupabaseConfigured();

  const avgRating =
    reviews.length > 0
      ? Number(
          (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
        )
      : restaurant.avgRating;

  const handleToggleLike = async () => {
    const delta = isLiked ? -1 : 1;
    const nextLiked = !isLiked;
    setLikedId(restaurant.id, nextLiked);
    setLikesCount((c) => Math.max(0, c + delta));

    try {
      const res = await fetch(`/api/restaurants/${restaurant.id}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delta }),
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.likesCount === "number" && !data.demo) {
          setLikesCount(data.likesCount);
        }
      }
    } catch {
      // keep optimistic
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${restaurant.name}｜楠梓食光地圖`,
          text: `${restaurant.zone}推薦：${restaurant.name}`,
          url,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);

    if (comment.trim().length < 2) {
      setReviewError("請輸入至少 2 個字的心得留言");
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/restaurants/${restaurant.id}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          comment: comment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data.error ?? "留言送出失敗");
        return;
      }
      if (data.review) {
        setReviews((prev) => [data.review, ...prev]);
        setComment("");
        setRating(5);
      }
    } catch {
      setReviewError("網路發生錯誤，請稍後再試");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-16">
      {/* 頂部導覽 */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1.5 text-xs sm:text-sm font-semibold text-stone-700 hover:bg-stone-200 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回楠梓地圖</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition cursor-pointer"
            >
              {copiedShare ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>已複製連結</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>分享</span>
                </>
              )}
            </button>
            <AuthButton onAuthChange={setAuthUser} compact />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-5 space-y-6">
        {/* 主視覺卡片 */}
        <section className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-sm">
          <div className="relative h-56 sm:h-72 w-full bg-stone-100">
            <RestaurantImage
              src={restaurant.imageUrl}
              alt={restaurant.name}
              cuisine={restaurant.cuisine}
              className="h-full w-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3 text-white">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                  <span className="rounded-full bg-orange-600 px-2.5 py-0.5 font-bold">
                    {restaurant.zone}
                  </span>
                  <span className="rounded-full bg-black/50 px-2.5 py-0.5 backdrop-blur-xs">
                    {restaurant.cuisine}
                  </span>
                  <span className="rounded-full bg-black/50 px-2.5 py-0.5 backdrop-blur-xs">
                    {restaurant.priceTier} ({PRICE_TIER_LABELS[restaurant.priceTier]})
                  </span>
                </div>
                <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {restaurant.name}
                </h1>
              </div>

              <button
                type="button"
                onClick={handleToggleLike}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold shadow-md transition cursor-pointer ${
                  isLiked
                    ? "bg-rose-500 text-white"
                    : "bg-white/95 text-stone-800 hover:bg-white"
                }`}
              >
                <Heart className={`h-4 w-4 ${isLiked ? "fill-white" : "text-rose-500"}`} />
                <span>{likesCount}</span>
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge status={status} showDetail />
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {avgRating > 0 ? avgRating.toFixed(1) : "尚無評分"}
                  <span className="font-normal text-amber-700">({reviews.length} 則評價)</span>
                </span>
              </div>

              <a
                href={restaurant.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white shadow-xs hover:bg-orange-700 transition"
              >
                <span>開啟 Google Maps 導航</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-stone-700">
              {restaurant.description}
            </p>

            {/* 招牌餐點與標籤 */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-stone-500">必點招牌：</span>
                {restaurant.signatureDishes.map((dish) => (
                  <span
                    key={dish}
                    className="rounded-full bg-orange-50 border border-orange-200/80 px-3 py-1 text-xs font-semibold text-orange-900"
                  >
                    {dish}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {restaurant.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* 地址與電話 + 回報 */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-stone-100">
              <div className="space-y-1 text-sm text-stone-600">
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-orange-600 shrink-0" />
                  <span>{restaurant.address}</span>
                </p>
                {restaurant.phone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-stone-400 shrink-0" />
                    <a href={`tel:${restaurant.phone}`} className="hover:underline">
                      {restaurant.phone}
                    </a>
                  </p>
                )}
              </div>

              <ReportIssueModal
                restaurantId={restaurant.id}
                restaurantName={restaurant.name}
              />
            </div>
          </div>
        </section>

        {/* 每週營業時間表（台灣時間） */}
        <section className="rounded-3xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="h-5 w-5 text-orange-600" />
            <h2 className="text-base font-bold text-stone-900">
              每週營業時間（台灣時間 Asia/Taipei）
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ORDERED_DAY_KEYS.map((dayKey) => {
              const isToday = dayKey === todayKey;
              const slots = restaurant.openingHours[dayKey] ?? [];
              return (
                <div
                  key={dayKey}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm ${
                    isToday
                      ? "bg-orange-50 border border-orange-200 font-bold text-orange-950"
                      : "bg-stone-50 text-stone-700"
                  }`}
                >
                  <span>
                    {DAY_LABELS[dayKey]}
                    {isToday && (
                      <span className="ml-1.5 rounded bg-orange-600 px-1.5 py-0.5 text-[10px] text-white">
                        今天
                      </span>
                    )}
                  </span>
                  <span className={slots.length === 0 ? "text-stone-400" : ""}>
                    {formatSlotsText(slots)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 評分與留言區 */}
        <section className="rounded-3xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-orange-600" />
              <h2 className="text-base font-bold text-stone-900">
                在地食客評價 ({reviews.length})
              </h2>
            </div>
          </div>

          {/* 發表評論表單 */}
          <form
            onSubmit={handleSubmitReview}
            className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 space-y-3"
          >
            {isDemoMode || !supabaseReady ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                目前為展示模式（免登入可先預覽評論流程，不會寫入永久資料庫；設定 Supabase 後將切換為 Google 登入防洗版）。
              </div>
            ) : !authUser ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-200 bg-orange-50 p-3">
                <span className="text-xs font-medium text-orange-900">
                  為了維持評價真實不洗版，評分與留言請先使用 Google 一鍵登入。
                </span>
                <AuthButton onAuthChange={setAuthUser} compact />
              </div>
            ) : null}

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-stone-700">你的評分：</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`${star} 顆星`}
                    className="p-0.5 cursor-pointer"
                  >
                    <Star
                      className={`h-5 w-5 transition ${
                        star <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-stone-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="分享實際用餐心得（推薦菜色、份量、排隊狀況...）"
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />

            {reviewError && <p className="text-xs font-medium text-rose-600">{reviewError}</p>}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submittingReview || (supabaseReady && !isDemoMode && !authUser)}
                className="rounded-xl bg-orange-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50 transition cursor-pointer"
              >
                {submittingReview ? "送出中..." : "發表評價"}
              </button>
            </div>
          </form>

          {/* 留言列表 */}
          <div className="space-y-3">
            {reviews.length === 0 ? (
              <p className="py-6 text-center text-sm text-stone-400">
                目前還沒有留言，搶頭香分享你的用餐心得吧！
              </p>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-stone-100 bg-stone-50/50 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {rev.authorAvatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={rev.authorAvatar}
                          alt={rev.authorName}
                          className="h-7 w-7 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
                          {rev.authorName.slice(0, 1)}
                        </div>
                      )}
                      <div>
                        <p className="text-xs font-bold text-stone-900">{rev.authorName}</p>
                        <p className="text-[11px] text-stone-400">
                          {new Date(rev.createdAt).toLocaleDateString("zh-TW", {
                            timeZone: "Asia/Taipei",
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rev.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-stone-200"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-stone-700">
                    {rev.comment}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
