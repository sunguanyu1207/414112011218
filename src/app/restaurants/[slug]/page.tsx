import { notFound } from "next/navigation";
import { RestaurantDetailClient } from "@/components/RestaurantDetailClient";
import { getRestaurantBySlug } from "@/lib/data";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const { restaurant } = await getRestaurantBySlug(slug);
  if (!restaurant) {
    return { title: "找不到餐廳｜楠梓食光地圖" };
  }
  return {
    title: `${restaurant.name}（${restaurant.zone}）｜楠梓食光地圖`,
    description: restaurant.description,
  };
}

export default async function RestaurantDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const { restaurant, reviews, isDemoMode } = await getRestaurantBySlug(slug);

  if (!restaurant) {
    notFound();
  }

  return (
    <RestaurantDetailClient
      restaurant={restaurant}
      initialReviews={reviews}
      isDemoMode={isDemoMode}
    />
  );
}
