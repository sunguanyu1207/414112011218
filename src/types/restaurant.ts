export const NANZIH_ZONES = [
  "高大特區",
  "楠梓火車站",
  "後勁 / 捷運站",
  "德賢 / 右昌商圈",
] as const;

export type NanzihZone = (typeof NANZIH_ZONES)[number];

export const CUISINE_CATEGORIES = [
  "台式小吃",
  "麵食 / 便當",
  "日式料理",
  "韓式 / 異國",
  "火鍋 / 燒烤",
  "早午餐 / 咖啡",
  "宵夜 / 炸物",
  "素食 / 輕食",
] as const;

export type CuisineCategory = (typeof CUISINE_CATEGORIES)[number];

export const PRICE_TIERS = ["$", "$$", "$$$"] as const;
export type PriceTier = (typeof PRICE_TIERS)[number];

export const PRICE_TIER_LABELS: Record<PriceTier, string> = {
  $: "150 以下",
  $$: "150 - 350",
  $$$: "350 以上",
};

export const CONTEXT_TAGS = [
  "平價學生餐",
  "外帶快速",
  "適合聚餐",
  "宵夜",
  "素食友善",
  "好停車",
] as const;

export type ContextTag = (typeof CONTEXT_TAGS)[number];

/** 0 = 週日, 1 = 週一, ..., 6 = 週六 */
export type DayOfWeekKey = "0" | "1" | "2" | "3" | "4" | "5" | "6";

export interface TimeSlot {
  /** 24小時制 HH:mm，例如 "11:00" */
  open: string;
  /** 24小時制 HH:mm；若小於等於 open 代表跨夜，例如 "02:00" */
  close: string;
}

export type WeeklySchedule = Record<DayOfWeekKey, TimeSlot[]>;

export type OpenState = "open" | "closing_soon" | "break" | "closed";

export interface OpeningStatus {
  state: OpenState;
  isOpenNow: boolean;
  label: string;
  detail: string;
}

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  zone: NanzihZone;
  cuisine: CuisineCategory;
  priceTier: PriceTier;
  tags: ContextTag[];
  address: string;
  lat: number;
  lng: number;
  phone?: string;
  googleMapsUrl: string;
  imageUrl: string;
  description: string;
  signatureDishes: string[];
  openingHours: WeeklySchedule;
  likesCount: number;
  avgRating: number;
  reviewsCount: number;
}

export interface Review {
  id: string;
  restaurantId: string;
  userId?: string;
  authorName: string;
  authorAvatar?: string | null;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface FilterState {
  query: string;
  zone: NanzihZone | "全部";
  cuisine: CuisineCategory | "全部";
  priceTier: PriceTier | "全部";
  tags: ContextTag[];
  onlyOpen: boolean;
  sortBy: "recommended" | "rating" | "likes" | "distance";
}
