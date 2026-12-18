import { NextResponse } from "next/server";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { NANZIH_ZONES, PRICE_TIERS } from "@/types/restaurant";

export async function POST(request: Request) {
  let payload: Record<string, unknown>;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "請求格式錯誤" }, { status: 400 });
  }

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const zone = typeof payload.zone === "string" ? payload.zone : "";
  const cuisine = typeof payload.cuisine === "string" ? payload.cuisine : "";
  const priceTier = typeof payload.priceTier === "string" ? payload.priceTier : "";
  const address = typeof payload.address === "string" ? payload.address.trim() : "";
  const googleMapsUrl =
    typeof payload.googleMapsUrl === "string" ? payload.googleMapsUrl.trim() : "";
  const reason = typeof payload.reason === "string" ? payload.reason.trim() : "";

  if (!name || !address || reason.length < 2) {
    return NextResponse.json({ error: "請填寫完整餐廳名稱、地址與推薦理由" }, { status: 400 });
  }

  if (!NANZIH_ZONES.includes(zone as (typeof NANZIH_ZONES)[number])) {
    return NextResponse.json({ error: "請選擇有效的楠梓生活圈" }, { status: 400 });
  }

  if (!PRICE_TIERS.includes(priceTier as (typeof PRICE_TIERS)[number])) {
    return NextResponse.json({ error: "請選擇有效的價位帶" }, { status: 400 });
  }

  if (!isServerSupabaseConfigured()) {
    return NextResponse.json({ ok: true, demo: true });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "資料庫連線失敗" }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "請先使用 Google 登入後再推薦新店" }, { status: 401 });
  }

  const submitterName =
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "在地食客";

  const { error } = await supabase.from("submissions").insert({
    user_id: user.id,
    submitter_name: submitterName,
    name,
    zone,
    cuisine,
    price_tier: priceTier,
    address,
    google_maps_url: googleMapsUrl || null,
    reason,
    status: "pending",
  });

  if (error) {
    return NextResponse.json({ error: "投稿寫入失敗，請稍後再試" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
