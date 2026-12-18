import { FoodExplorer } from "@/components/FoodExplorer";
import { getRestaurants } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { restaurants, isDemoMode } = await getRestaurants();
  return <FoodExplorer initialRestaurants={restaurants} isDemoMode={isDemoMode} />;
}
