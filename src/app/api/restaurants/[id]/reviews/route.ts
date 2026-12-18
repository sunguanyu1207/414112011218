import { NextResponse } from "next/server";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  let rating = 5;
  let comment = "";
  try {
    const body = await request.json();
    rating = Number(body?.rating);
    comment = typeof body?.comment === "string" ? body.comment.trim() : "";
  } catch {
    return NextResponse.json({ error: "請求格式錯誤" }, { status: 400 });
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "評分須為 1 到 5 顆星" }, { status: 400 });
  }

  if (comment.length < 2 || comment.length > 500) {
    return NextResponse.json({ error: "留言長度須介於 2 到 500 字" }, { status: 400 });
  }

  if (!isServerSupabaseConfigured()) {
    return NextResponse.json({
      demo: true,
      review: {
        id: `demo-${Date.now()}`,
        restaurantId: id,
        authorName: "展示訪客",
        authorAvatar: null,
        rating,
        comment,
        createdAt: new Date().toISOString(),
      },
    });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "資料庫未設定" }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "請先使用 Google 登入後再發表評價" }, { status: 401 });
  }

  const authorName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email?.split("@")[0] ||
    "在地食客";
  const authorAvatar = (user.user_metadata?.avatar_url as string | undefined) ?? null;

  const { data, error } = await supabase
    .from("reviews")
    .insert({
      restaurant_id: id,
      user_id: user.id,
      author_name: authorName,
      author_avatar: authorAvatar,
      rating,
      comment,
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "寫入留言失敗，請稍後再試" }, { status: 500 });
  }

  return NextResponse.json({
    review: {
      id: data.id,
      restaurantId: data.restaurant_id,
      userId: data.user_id,
      authorName: data.author_name,
      authorAvatar: data.author_avatar,
      rating: data.rating,
      comment: data.comment,
      createdAt: data.created_at,
    },
  });
}
