"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import L from "leaflet";
import { NANZIH_CENTER } from "@/lib/geo";
import { getOpeningStatus } from "@/lib/hours";
import type { Restaurant } from "@/types/restaurant";

interface NanzihMapProps {
  restaurants: Restaurant[];
  selectedId: string | null;
  onSelect: (restaurant: Restaurant) => void;
  userLocation: { lat: number; lng: number } | null;
  focusCenter?: [number, number] | null;
  isVisible?: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function NanzihMap({
  restaurants,
  selectedId,
  onSelect,
  userLocation,
  focusCenter,
  isVisible = true,
}: NanzihMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // 初始化地圖
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: NANZIH_CENTER,
      zoom: 14,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);

    // CartoDB Voyager 免費圖資（免 API Key，支援繁體中文地標且畫面清爽）
    L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; CARTO',
      subdomains: "abcd",
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      userLayerRef.current = null;
    };
  }, []);

  // 手機切換顯示地圖時重新計算容器尺寸
  useEffect(() => {
    if (isVisible && mapRef.current) {
      const timer = setTimeout(() => {
        mapRef.current?.invalidateSize();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [isVisible]);

  // 切換生活圈時平移地圖中心
  useEffect(() => {
    if (focusCenter && mapRef.current) {
      mapRef.current.flyTo(focusCenter, 14, { duration: 0.6 });
    }
  }, [focusCenter]);

  // 更新餐廳標記
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    restaurants.forEach((restaurant) => {
      const status = getOpeningStatus(restaurant.openingHours);
      const isSelected = restaurant.id === selectedId;

      const bgClass = isSelected
        ? "bg-orange-600 text-white border-white scale-110 shadow-lg ring-4 ring-orange-500/30"
        : status.isOpenNow
          ? "bg-white text-stone-900 border-emerald-500 shadow-md hover:scale-105"
          : "bg-stone-100 text-stone-500 border-stone-300 shadow-sm opacity-85";

      const dotColor = isSelected
        ? "bg-white"
        : status.state === "open"
          ? "bg-emerald-500"
          : status.state === "closing_soon"
            ? "bg-amber-500"
            : "bg-stone-400";

      const icon = L.divIcon({
        className: "custom-restaurant-pin",
        html: `
          <div class="relative flex flex-col items-center cursor-pointer transition-transform duration-150">
            <div class="flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${bgClass}">
              <span class="h-2 w-2 rounded-full ${dotColor}"></span>
              <span>${escapeHtml(restaurant.priceTier)}</span>
              <span class="max-w-[96px] truncate">${escapeHtml(restaurant.name)}</span>
            </div>
            <div class="h-2 w-2 rotate-45 -mt-1 border-r-2 border-b-2 ${
              isSelected
                ? "bg-orange-600 border-white"
                : status.isOpenNow
                  ? "bg-white border-emerald-500"
                  : "bg-stone-100 border-stone-300"
            }"></div>
          </div>
        `,
        iconSize: [120, 36],
        iconAnchor: [60, 36],
      });

      const marker = L.marker([restaurant.lat, restaurant.lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : status.isOpenNow ? 100 : 0,
      });

      marker.on("click", () => {
        onSelectRef.current(restaurant);
      });

      marker.addTo(layer);
    });
  }, [restaurants, selectedId]);

  // 選中餐廳時平滑移動地圖
  useEffect(() => {
    if (!selectedId || !mapRef.current) return;
    const target = restaurants.find((r) => r.id === selectedId);
    if (target) {
      mapRef.current.flyTo([target.lat, target.lng], Math.max(mapRef.current.getZoom(), 15), {
        duration: 0.5,
      });
    }
  }, [selectedId, restaurants]);

  // 顯示使用者 GPS 位置藍點
  useEffect(() => {
    const layer = userLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (!userLocation) return;

    const gpsIcon = L.divIcon({
      className: "custom-restaurant-pin",
      html: `
        <div class="relative flex items-center justify-center w-6 h-6">
          <span class="absolute w-6 h-6 rounded-full bg-blue-500/40 gps-pulse"></span>
          <span class="relative w-3.5 h-3.5 rounded-full bg-blue-600 border-2 border-white shadow"></span>
        </div>
      `,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    L.marker([userLocation.lat, userLocation.lng], {
      icon: gpsIcon,
      interactive: false,
      zIndexOffset: 900,
    }).addTo(layer);
  }, [userLocation]);

  return (
    <div className="relative h-full w-full bg-stone-200">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
