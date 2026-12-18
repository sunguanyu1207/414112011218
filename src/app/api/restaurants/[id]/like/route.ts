import { NextResponse } from "next/server";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  let delta = 1;
  try {
    const body = await request.json();
    if (body?.delta === -1 || body?.delta === 1) {
      delta = body.delta;
    }
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!isServerSupabaseConfigured()) {
    return NextResponse.json({ demo: true, delta });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ demo: true, delta });
  }

  const { data, error } = await supabase.rpc("increment_restaurant_like", {
    target_id: id,
    delta,
  });

  if (error) {
    return NextResponse.json({ error: "更新按讚失敗" }, { status: 500 });
  }

  return NextResponse.json({ likesCount: data, demo: false });
}
