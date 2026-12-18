-- ============================================================
-- 高雄楠梓美食地圖 (Nanzih Food Map) - Supabase PostgreSQL Schema
-- 請在 Supabase Dashboard -> SQL Editor 貼上並執行此檔案
-- ============================================================

create extension if not exists "pgcrypto";

-- 1. 餐廳主表
create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  zone text not null check (zone in ('高大特區', '楠梓火車站', '後勁 / 捷運站', '德賢 / 右昌商圈')),
  cuisine text not null,
  price_tier text not null check (price_tier in ('$', '$$', '$$$')),
  tags text[] not null default '{}',
  address text not null,
  lat double precision not null,
  lng double precision not null,
  phone text,
  google_maps_url text not null,
  image_url text not null,
  description text not null,
  signature_dishes text[] not null default '{}',
  opening_hours jsonb not null,
  likes_count integer not null default 0 check (likes_count >= 0),
  avg_rating numeric(3, 2) not null default 0,
  reviews_count integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_restaurants_zone on public.restaurants (zone);
create index if not exists idx_restaurants_published on public.restaurants (is_published);

-- 2. 使用者評分與留言（需 Google OAuth 登入）
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  author_avatar text,
  rating integer not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 2 and 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_restaurant on public.reviews (restaurant_id, created_at desc);

-- 3. 在地人推薦新店投稿（預設 pending，由管理員於 Supabase 審核上架）
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  submitter_name text,
  name text not null check (char_length(name) between 1 and 100),
  zone text not null check (zone in ('高大特區', '楠梓火車站', '後勁 / 捷運站', '德賢 / 右昌商圈')),
  cuisine text not null,
  price_tier text not null check (price_tier in ('$', '$$', '$$$')),
  address text not null,
  google_maps_url text,
  reason text not null check (char_length(reason) between 2 and 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

-- 4. 歇業 / 營業時間錯誤回報
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  report_type text not null check (report_type in ('closed', 'wrong_hours', 'wrong_info')),
  details text check (char_length(details) <= 500),
  created_at timestamptz not null default now()
);

-- 5. 自動重算餐廳平均評分與留言數 Trigger
create or replace function public.recompute_restaurant_rating()
returns trigger
language plpgsql
security definer
as $$
declare
  target_restaurant_id uuid;
begin
  target_restaurant_id := coalesce(new.restaurant_id, old.restaurant_id);
  update public.restaurants
  set
    avg_rating = coalesce((
      select round(avg(rating)::numeric, 2)
      from public.reviews
      where restaurant_id = target_restaurant_id
    ), 0),
    reviews_count = (
      select count(*)
      from public.reviews
      where restaurant_id = target_restaurant_id
    )
  where id = target_restaurant_id;
  return null;
end;
$$;

drop trigger if exists trg_reviews_recompute on public.reviews;
create trigger trg_reviews_recompute
after insert or update or delete on public.reviews
for each row execute function public.recompute_restaurant_rating();

-- 6. 免登入按讚安全 RPC（只允許 +1 或 -1）
create or replace function public.increment_restaurant_like(target_id uuid, delta integer)
returns integer
language plpgsql
security definer
as $$
declare
  new_count integer;
begin
  if delta not in (-1, 1) then
    raise exception 'Invalid delta';
  end if;

  update public.restaurants
  set likes_count = greatest(0, likes_count + delta)
  where id = target_id and is_published = true
  returning likes_count into new_count;

  return coalesce(new_count, 0);
end;
$$;

-- 7. Row Level Security (RLS) 權限設定
alter table public.restaurants enable row level security;
alter table public.reviews enable row level security;
alter table public.submissions enable row level security;
alter table public.reports enable row level security;

-- restaurants: 所有人可讀取已上架餐廳
drop policy if exists "Public can read published restaurants" on public.restaurants;
create policy "Public can read published restaurants"
  on public.restaurants for select
  using (is_published = true);

-- reviews: 所有人可讀；已登入使用者可新增、刪除自己的留言
drop policy if exists "Public can read reviews" on public.reviews;
create policy "Public can read reviews"
  on public.reviews for select
  using (true);

drop policy if exists "Authenticated users can insert own reviews" on public.reviews;
create policy "Authenticated users can insert own reviews"
  on public.reviews for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own reviews" on public.reviews;
create policy "Users can delete own reviews"
  on public.reviews for delete
  to authenticated
  using (auth.uid() = user_id);

-- submissions: 已登入使用者可投稿、查看自己的投稿
drop policy if exists "Authenticated users can submit restaurants" on public.submissions;
create policy "Authenticated users can submit restaurants"
  on public.submissions for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can read own submissions" on public.submissions;
create policy "Users can read own submissions"
  on public.submissions for select
  to authenticated
  using (auth.uid() = user_id);

-- reports: 任何人皆可送出錯誤回報（不公開讀取）
drop policy if exists "Anyone can submit restaurant report" on public.reports;
create policy "Anyone can submit restaurant report"
  on public.reports for insert
  with check (true);
