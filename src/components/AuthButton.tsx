"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { LogIn, LogOut, User as UserIcon } from "lucide-react";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";

interface AuthButtonProps {
  onAuthChange?: (user: User | null) => void;
  compact?: boolean;
}

export function AuthButton({ onAuthChange, compact = false }: AuthButtonProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [showDemoHint, setShowDemoHint] = useState(false);
  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      onAuthChange?.(data.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      onAuthChange?.(nextUser);
    });

    return () => subscription.unsubscribe();
  }, [onAuthChange]);

  const handleGoogleLogin = async () => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setShowDemoHint(true);
      setTimeout(() => setShowDemoHint(false), 3500);
      return;
    }

    setLoading(true);
    try {
      const nextPath = window.location.pathname + window.location.search;
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    setLoading(true);
    try {
      await supabase.auth.signOut();
    } finally {
      setLoading(false);
    }
  };

  if (user) {
    const displayName =
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined) ||
      user.email?.split("@")[0] ||
      "在地食客";
    const avatarUrl = user.user_metadata?.avatar_url as string | undefined;

    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-full bg-stone-100 py-1 pl-1 pr-2.5 text-xs font-medium text-stone-700 border border-stone-200">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={displayName}
              className="h-6 w-6 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-100 text-orange-700">
              <UserIcon className="h-3.5 w-3.5" />
            </span>
          )}
          <span className="max-w-[84px] truncate hidden sm:inline">{displayName}</span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loading}
          title="登出"
          className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50 transition cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden md:inline">登出</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        className={`inline-flex items-center gap-1.5 rounded-full border font-medium transition cursor-pointer ${
          supabaseReady
            ? "border-stone-300 bg-white text-stone-800 hover:bg-stone-50 shadow-xs"
            : "border-stone-200 bg-stone-100 text-stone-600 hover:bg-stone-200/70"
        } ${compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-1.5 text-xs sm:text-sm"}`}
      >
        <LogIn className="h-3.5 w-3.5 text-orange-600" />
        <span>{loading ? "前往登入..." : "Google 登入"}</span>
      </button>

      {showDemoHint && (
        <div className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 shadow-lg z-50">
          目前為本地展示模式，尚未設定 Supabase 環境變數。設定完成後即可啟用 Google 一鍵登入與真實留言！
        </div>
      )}
    </div>
  );
}
