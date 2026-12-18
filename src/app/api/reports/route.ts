import { NextResponse } from "next/server";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";

const ALLOWED_TYPES = ["closed", "wrong_hours", "wrong_info"] as const;

export async function POST(request: Request) {
  let payload: Record<string, unknown>;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "請求格式錯誤" }, { status: 400 });
  }

  const restaurantId =
    typeof payload.restaurantId === "string" ? payload.restaurantId : "";
  const reportType =
    typeof payload.reportType === "string" ? payload.reportType : "";
  const details =
    typeof payload.details === "string" ? payload.details.trim().slice(0, 500) : "";

  if (!restaurantId || !ALLOWED_TYPES.includes(reportType as (typeof ALLOWED_TYPES)[number])) {
    return NextResponse.json({ error: "缺少必要欄位或問題類型不合法" }, { status: 400 });
  }

  if (!isServerSupabaseConfigured()) {
    return NextResponse.json({ ok: true, demo: true });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: true, demo: true });
  }

  const { error } = await supabase.from("reports").insert({
    restaurant_id: restaurantId,
    report_type: reportType,
    details: details || null,
  });

  if (error) {
    return NextResponse.json({ error: "送出回報失敗" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
