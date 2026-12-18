"use client";

import { useState } from "react";
import { CheckCircle2, PlusCircle, X } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  CUISINE_CATEGORIES,
  NANZIH_ZONES,
  PRICE_TIERS,
  PRICE_TIER_LABELS,
} from "@/types/restaurant";

interface SubmitRestaurantModalProps {
  isOpen: boolean;
  isLoggedIn: boolean;
  onClose: () => void;
}

export function SubmitRestaurantModal({
  isOpen,
  isLoggedIn,
  onClose,
}: SubmitRestaurantModalProps) {
  const [name, setName] = useState("");
  const [zone, setZone] = useState<string>(NANZIH_ZONES[0]);
  const [cuisine, setCuisine] = useState<string>(CUISINE_CATEGORIES[0]);
  const [priceTier, setPriceTier] = useState<string>(PRICE_TIERS[0]);
  const [address, setAddress] = useState("");
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const supabaseReady = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !address.trim() || !reason.trim()) {
      setError("請完整填寫店名、地址與推薦理由");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          zone,
          cuisine,
          priceTier,
          address: address.trim(),
          googleMapsUrl: googleMapsUrl.trim(),
          reason: reason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "投稿失敗，請稍後再試");
        return;
      }
      setDone(true);
      setName("");
      setAddress("");
      setGoogleMapsUrl("");
      setReason("");
    } catch {
      setError("網路發生錯誤，請稍後再試");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-stone-100 bg-white px-5 py-4">
          <div className="flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-orange-600" />
            <div>
              <h2 className="text-base font-bold text-stone-900">推薦楠梓新店投稿</h2>
              <p className="text-xs text-stone-500">在地人的私房愛店，審核通過後會放上地圖</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          {done ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
              <h3 className="mt-3 text-lg font-bold text-stone-900">感謝你的口袋名單！</h3>
              <p className="mt-1 text-sm text-stone-600">
                {supabaseReady
                  ? "已送進審核清單，確認營業資訊後就會上架到楠梓美食地圖。"
                  : "目前為展示模式（模擬送出成功），接上 Supabase 後將自動寫入審核資料表。"}
              </p>
              <button
                type="button"
                onClick={() => {
                  setDone(false);
                  onClose();
                }}
                className="mt-5 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 cursor-pointer"
              >
                返回地圖
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {supabaseReady && !isLoggedIn && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  投稿新店需先點右上角「Google 登入」，以確保推薦來源真實不重複洗版。
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  餐廳名稱 *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：藍田阿婆麵線羹"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">生活圈</label>
                  <select
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-2.5 py-2 text-sm bg-white focus:border-orange-500 focus:outline-none"
                  >
                    {NANZIH_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">料理分類</label>
                  <select
                    value={cuisine}
                    onChange={(e) => setCuisine(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-2.5 py-2 text-sm bg-white focus:border-orange-500 focus:outline-none"
                  >
                    {CUISINE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">人均價位</label>
                  <select
                    value={priceTier}
                    onChange={(e) => setPriceTier(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-2.5 py-2 text-sm bg-white focus:border-orange-500 focus:outline-none"
                  >
                    {PRICE_TIERS.map((p) => (
                      <option key={p} value={p}>
                        {p} ({PRICE_TIER_LABELS[p]})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  楠梓區地址 *
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="高雄市楠梓區..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Google Maps 連結（選填）
                </label>
                <input
                  type="url"
                  value={googleMapsUrl}
                  onChange={(e) => setGoogleMapsUrl(e.target.value)}
                  placeholder="https://maps.app.goo.gl/..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  為什麼推薦這家？必點招牌是？ *
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="例如：CP 值超高、加飯免費、宵夜開到一點..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  required
                />
              </div>

              {error && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || (supabaseReady && !isLoggedIn)}
                className="w-full rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50 transition cursor-pointer"
              >
                {submitting ? "送出中..." : "送出推薦投稿"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
