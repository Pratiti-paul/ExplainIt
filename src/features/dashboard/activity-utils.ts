import type {
  ActivityChartBucket,
  DashboardActivityEvent,
  DashboardActivitySeries,
  RecentActivityItem,
} from "./types.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export function getGreetingForHour(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 22) return "Good evening";
  return "Welcome back";
}

export function formatDashboardDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatShortDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

export function truncatePreview(text: string, maxLength: number = 96): string {
  const cleaned = text.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, Math.max(0, maxLength - 3)).trimEnd()}...`;
}

function incrementBucket(
  bucket: ActivityChartBucket,
  kind: DashboardActivityEvent["kind"],
): void {
  if (kind === "question") bucket.questions += 1;
  else if (kind === "answer") bucket.answers += 1;
  else bucket.communities += 1;
  bucket.total += 1;
}

/**
 * Aggregates real timestamped contribution events into:
 * - weekly: 7 daily buckets ending today (UTC)
 * - monthly: 4 seven-day buckets ending today (UTC)
 * Never fabricates activity when no events exist.
 */
export function buildActivitySeries(
  events: readonly DashboardActivityEvent[],
  now: Date = new Date(),
): DashboardActivitySeries {
  const todayStart = startOfUtcDay(now);
  const weekdayFmt = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: "UTC",
  });
  const monthDayFmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

  // 7 daily buckets (oldest -> today)
  const weekly: ActivityChartBucket[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(todayStart.getTime() - offset * DAY_MS);
    weekly.push({
      id: `d-${day.toISOString().slice(0, 10)}`,
      label: weekdayFmt.format(day),
      fullLabel: monthDayFmt.format(day),
      questions: 0,
      answers: 0,
      communities: 0,
      total: 0,
    });
  }

  // 4 weekly buckets covering the last 28 days (oldest -> most recent)
  const monthly: ActivityChartBucket[] = [];
  for (let weekIdx = 3; weekIdx >= 0; weekIdx -= 1) {
    const rangeEnd = new Date(todayStart.getTime() - weekIdx * 7 * DAY_MS);
    const rangeStart = new Date(rangeEnd.getTime() - 6 * DAY_MS);
    monthly.push({
      id: `w-${rangeStart.toISOString().slice(0, 10)}`,
      label: `Wk ${4 - weekIdx}`,
      fullLabel: `${monthDayFmt.format(rangeStart)} – ${monthDayFmt.format(rangeEnd)}`,
      questions: 0,
      answers: 0,
      communities: 0,
      total: 0,
    });
  }

  let weeklyTotal = 0;
  let monthlyTotal = 0;

  for (const event of events) {
    const eventDay = startOfUtcDay(event.createdAt);
    const diffDays = Math.floor(
      (todayStart.getTime() - eventDay.getTime()) / DAY_MS,
    );
    if (diffDays < 0 || diffDays >= 28) continue;

    // Assign into 4-week monthly bucket
    const weekFromEnd = Math.floor(diffDays / 7); // 0 = most recent week
    const monthlyIndex = 3 - weekFromEnd;
    if (monthly[monthlyIndex]) {
      incrementBucket(monthly[monthlyIndex], event.kind);
      monthlyTotal += 1;
    }

    // Assign into 7-day weekly bucket
    if (diffDays < 7) {
      const weeklyIndex = 6 - diffDays;
      if (weekly[weeklyIndex]) {
        incrementBucket(weekly[weeklyIndex], event.kind);
        weeklyTotal += 1;
      }
    }
  }

  return {
    weekly,
    monthly,
    weeklyTotal,
    monthlyTotal,
  };
}

export function mergeRecentActivity(
  items: readonly RecentActivityItem[],
  limit: number = 6,
): RecentActivityItem[] {
  return [...items]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit);
}
