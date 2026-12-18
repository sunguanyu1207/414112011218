import { SEED_RESTAURANTS, SEED_REVIEWS } from "@/data/seed-restaurants";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import type {
  ContextTag,
  CuisineCategory,
  NanzihZone,
  PriceTier,
  Restaurant,
  Review,
  WeeklySchedule,
} from "@/types/restaurant";

interface RestaurantRow {
  id: string;
  slug: string;
  name: string;
  zone: string;
  cuisine: string;
  price_tier: string;
  tags: string[] | null;
  address: string;
  lat: number;
  lng: number;
  phone: string | null;
  google_maps_url: string;
  image_url: string;
  description: string;
  signature_dishes: string[] | null;
  opening_hours: WeeklySchedule;
  likes_count: number;
  avg_rating: number | string;
  reviews_count: number;
}

interface ReviewRow {
  id: string;
  restaurant_id: string;
  user_id: string | null;
  author_name: string;
  author_avatar: string | null;
  rating: number;
  comment: string;
  created_at: string;
}

function mapRestaurantRow(row: RestaurantRow): Restaurant {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    zone: row.zone as NanzihZone,
    cuisine: row.cuisine as CuisineCategory,
    priceTier: row.price_tier as PriceTier,
    tags: (row.tags ?? []) as ContextTag[],
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    phone: row.phone ?? undefined,
    googleMapsUrl: row.google_maps_url,
    imageUrl: row.image_url,
    description: row.description,
    signatureDishes: row.signature_dishes ?? [],
    openingHours: row.opening_hours,
    likesCount: row.likes_count ?? 0,
    avgRating: Number(row.avg_rating ?? 0),
    reviewsCount: row.reviews_count ?? 0,
  };
}

function mapReviewRow(row: ReviewRow): Review {
  return {
    id: row.id,
    restaurantId: row.restaurant_id,
    userId: row.user_id ?? undefined,
    authorName: row.author_name,
    authorAvatar: row.author_avatar,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.created_at,
  };
}

export async function getRestaurants(): Promise<{
  restaurants: Restaurant[];
  isDemoMode: boolean;
}> {
  if (!isServerSupabaseConfigured()) {
    return { restaurants: SEED_RESTAURANTS, isDemoMode: true };
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return { restaurants: SEED_RESTAURANTS, isDemoMode: true };
    }

    const { data, error } = await supabase
      .from("restaurants")
      .select("*")
      .eq("is_published", true)
      .order("likes_count", { ascending: false });

    if (error || !data || data.length === 0) {
      return { restaurants: SEED_RESTAURANTS, isDemoMode: true };
    }

    return {
      restaurants: (data as RestaurantRow[]).map(mapRestaurantRow),
      isDemoMode: false,
    };
  } catch {
    return { restaurants: SEED_RESTAURANTS, isDemoMode: true };
  }
}

export async function getRestaurantBySlug(slug: string): Promise<{
  restaurant: Restaurant | null;
  reviews: Review[];
  isDemoMode: boolean;
}> {
  if (!isServerSupabaseConfigured()) {
    const found = SEED_RESTAURANTS.find((r) => r.slug === slug) ?? null;
    const reviews = found
      ? SEED_REVIEWS.filter((rev) => rev.restaurantId === found.id)
      : [];
    return { restaurant: found, reviews, isDemoMode: true };
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      const found = SEED_RESTAURANTS.find((r) => r.slug === slug) ?? null;
      const reviews = found
        ? SEED_REVIEWS.filter((rev) => rev.restaurantId === found.id)
        : [];
      return { restaurant: found, reviews, isDemoMode: true };
    }

    const { data, error } = await supabase
      .from("restaurants")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (error || !data) {
      const found = SEED_RESTAURANTS.find((r) => r.slug === slug) ?? null;
      const reviews = found
        ? SEED_REVIEWS.filter((rev) => rev.restaurantId === found.id)
        : [];
      return { restaurant: found, reviews, isDemoMode: true };
    }

    const restaurant = mapRestaurantRow(data as RestaurantRow);
    const { data: reviewRows } = await supabase
      .from("reviews")
      .select("*")
      .eq("restaurant_id", restaurant.id)
      .order("created_at", { ascending: false });

    return {
      restaurant,
      reviews: ((reviewRows ?? []) as ReviewRow[]).map(mapReviewRow),
      isDemoMode: false,
    };
  } catch {
    const found = SEED_RESTAURANTS.find((r) => r.slug === slug) ?? null;
    const reviews = found
      ? SEED_REVIEWS.filter((rev) => rev.restaurantId === found.id)
      : [];
    return { restaurant: found, reviews, isDemoMode: true };
  }
}
