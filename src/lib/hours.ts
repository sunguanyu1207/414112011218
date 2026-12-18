import type { DayOfWeekKey, OpeningStatus, TimeSlot, WeeklySchedule } from "@/types/restaurant";

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export const DAY_LABELS: Record<DayOfWeekKey, string> = {
  "1": "週一",
  "2": "週二",
  "3": "週三",
  "4": "週四",
  "5": "週五",
  "6": "週六",
  "0": "週日",
};

export const ORDERED_DAY_KEYS: DayOfWeekKey[] = ["1", "2", "3", "4", "5", "6", "0"];

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function getTaipeiClock(date: Date = new Date()): {
  dayIndex: number;
  minutesOfDay: number;
  formattedTime: string;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Taipei",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const weekdayStr = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "12";
  const minuteStr = parts.find((p) => p.type === "minute")?.value ?? "00";

  const hour = Number(hourStr) % 24;
  const minute = Number(minuteStr);

  return {
    dayIndex: WEEKDAY_MAP[weekdayStr] ?? 1,
    minutesOfDay: hour * 60 + minute,
    formattedTime: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
  };
}

function findNextOpeningHint(schedule: WeeklySchedule, currentDayIndex: number): string {
  for (let offset = 1; offset <= 7; offset++) {
    const nextIdx = (currentDayIndex + offset) % 7;
    const key = String(nextIdx) as DayOfWeekKey;
    const slots = schedule[key] ?? [];
    if (slots.length > 0) {
      const sorted = [...slots].sort((a, b) => parseMinutes(a.open) - parseMinutes(b.open));
      const dayText = offset === 1 ? "明日" : DAY_LABELS[key];
      return `${dayText} ${sorted[0].open} 營業`;
    }
  }
  return "暫無營業時段";
}

/**
 * 強制以台灣時間 (Asia/Taipei) 計算營業狀態，支援：
 * 1. 每日多時段（午休空班）
 * 2. 跨夜營業（如 18:00-02:00）
 * 3. 公休日
 */
export function getOpeningStatus(schedule: WeeklySchedule, now: Date = new Date()): OpeningStatus {
  const { dayIndex, minutesOfDay } = getTaipeiClock(now);
  const prevDayIndex = (dayIndex + 6) % 7;

  // 1. 先檢查「昨天跨夜延續到今天凌晨」的時段
  const yesterdaySlots = schedule[String(prevDayIndex) as DayOfWeekKey] ?? [];
  for (const slot of yesterdaySlots) {
    const openMin = parseMinutes(slot.open);
    const closeMin = parseMinutes(slot.close);
    if (closeMin <= openMin && minutesOfDay < closeMin) {
      const remaining = closeMin - minutesOfDay;
      if (remaining <= 30) {
        return {
          state: "closing_soon",
          isOpenNow: true,
          label: "即將打烊",
          detail: `營業至 ${slot.close}（剩 ${remaining} 分鐘）`,
        };
      }
      return {
        state: "open",
        isOpenNow: true,
        label: "營業中",
        detail: `跨夜營業至 ${slot.close}`,
      };
    }
  }

  // 2. 檢查今天的營業時段
  const todayKey = String(dayIndex) as DayOfWeekKey;
  const todaySlots = [...(schedule[todayKey] ?? [])].sort(
    (a, b) => parseMinutes(a.open) - parseMinutes(b.open)
  );

  for (const slot of todaySlots) {
    const openMin = parseMinutes(slot.open);
    const closeMin = parseMinutes(slot.close);
    const effectiveClose = closeMin <= openMin ? closeMin + 1440 : closeMin;

    if (minutesOfDay >= openMin && minutesOfDay < effectiveClose) {
      const remaining = effectiveClose - minutesOfDay;
      if (remaining <= 30) {
        return {
          state: "closing_soon",
          isOpenNow: true,
          label: "即將打烊",
          detail: `將於 ${slot.close} 打烊（剩 ${remaining} 分鐘）`,
        };
      }
      return {
        state: "open",
        isOpenNow: true,
        label: "營業中",
        detail: `營業至 ${slot.close}`,
      };
    }
  }

  // 3. 尚未營業 / 午休 / 公休 / 已打烊
  if (todaySlots.length === 0) {
    return {
      state: "closed",
      isOpenNow: false,
      label: "今日公休",
      detail: findNextOpeningHint(schedule, dayIndex),
    };
  }

  const upcomingToday = todaySlots.find((slot) => parseMinutes(slot.open) > minutesOfDay);
  if (upcomingToday) {
    const hadEarlierSlot = todaySlots.some((slot) => parseMinutes(slot.open) < minutesOfDay);
    if (hadEarlierSlot) {
      return {
        state: "break",
        isOpenNow: false,
        label: "休息中",
        detail: `${upcomingToday.open} 恢復營業`,
      };
    }
    return {
      state: "closed",
      isOpenNow: false,
      label: "尚未營業",
      detail: `今日 ${upcomingToday.open} 開始營業`,
    };
  }

  return {
    state: "closed",
    isOpenNow: false,
    label: "已打烊",
    detail: findNextOpeningHint(schedule, dayIndex),
  };
}

export function formatSlotsText(slots: TimeSlot[]): string {
  if (!slots || slots.length === 0) return "公休";
  return slots.map((s) => `${s.open}-${s.close}`).join("、");
}

export function getTodayDayKey(now: Date = new Date()): DayOfWeekKey {
  const { dayIndex } = getTaipeiClock(now);
  return String(dayIndex) as DayOfWeekKey;
}
