export const NANZIH_CENTER: [number, number] = [22.7265, 120.3035];

export const ZONE_CENTERS: Record<string, [number, number]> = {
  高大特區: [22.7318, 120.2856],
  楠梓火車站: [22.7276, 120.3241],
  "後勁 / 捷運站": [22.7208, 120.3106],
  "德賢 / 右昌商圈": [22.7224, 120.2938],
};

/** Haversine formula: 回傳兩組經緯度的直線距離（公尺） */
export function getDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}
