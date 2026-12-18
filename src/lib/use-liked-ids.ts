"use client";

import { useCallback, useSyncExternalStore } from "react";

const LIKED_STORAGE_KEY = "nanzih_food_liked_ids";
const LIKED_CHANGE_EVENT = "nanzih-liked-change";
const EMPTY_LIST: string[] = [];

let cachedRaw: string | null = null;
let cachedParsed: string[] = EMPTY_LIST;

function getSnapshot(): string[] {
  try {
    const raw = localStorage.getItem(LIKED_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_LIST;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed) ? parsed : EMPTY_LIST;
    return cachedParsed;
  } catch {
    return EMPTY_LIST;
  }
}

function getServerSnapshot(): string[] {
  return EMPTY_LIST;
}

function subscribe(callback: () => void): () => void {
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(LIKED_CHANGE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(LIKED_CHANGE_EVENT, handler);
  };
}

export function useLikedIds() {
  const likedIds = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setLikedId = useCallback((id: string, liked: boolean) => {
    const current = getSnapshot();
    const next = liked
      ? Array.from(new Set([...current, id]))
      : current.filter((item) => item !== id);
    try {
      localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(next));
      cachedRaw = JSON.stringify(next);
      cachedParsed = next;
      window.dispatchEvent(new Event(LIKED_CHANGE_EVENT));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  return { likedIds, setLikedId };
}
