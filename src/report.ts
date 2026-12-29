export type Period = Readonly<{ year: number; end: string }>;
type Day = Readonly<{ date: string; tokens: number; agents: readonly string[] }>;
export type DailyRecord = Day & { readonly cache: number | null };
type Rank = readonly [name: string, days: number];
type Streak = Readonly<{ days: number; start: string; end: string }>;
type Title =
  | "The Accelerator"
  | "The Unstoppable"
  | "The Multitasker"
  | "The Explorer"
  | "Year in Code";
type Summary = Period &
  Readonly<{
    days: number;
    total: number;
    cacheShare: number | null;
    multi: number;
    ranking: readonly Rank[];
    sums: readonly number[];
    title: Title;
    data: readonly Day[];
  }>;
type TimelineDay = Readonly<{
  date: string;
  active: number;
  multi: number;
  leaders: readonly Rank[];
}>;
type CalendarCell = Readonly<{
  week: number;
  weekday: number;
  monthStart: number | null;
  future: boolean;
  intensity: number | null;
  highlight: boolean;
}>;
type Insights = Readonly<{
  timeline: readonly TimelineDay[];
  weeks: readonly number[];
  calendar: readonly CalendarCell[];
  peakTokens: number;
  top: number;
  max: number;
  first: number;
  multiplier: number | null;
  peakShare: number;
  recent: Readonly<{ from: number; to: number; share: number }> | null;
}>;
export type ActiveReport = Readonly<{
  json: Summary & { readonly peak: string; readonly streak: Streak };
  insights: Insights;
}>;
type Report =
  | ActiveReport
  | Readonly<{
      json: Summary & {
        readonly peak: null;
        readonly streak: null;
        readonly days: 0;
        readonly cacheShare: null;
      };
      insights: null;
    }>;

export function report(rows: readonly DailyRecord[], { year, end }: Period): Report {
  const start = Date.parse(year + "-01-01"),
    day = 86400000;
  const data: Day[] = Array.from({ length: 1 + (Date.parse(end) - start) / day }, (_, i) => ({
    date: new Date(start + i * day).toISOString().slice(0, 10),
    tokens: 0,
    agents: [],
  }));
  let cache: number | null = 0;
  for (const { date, tokens, agents, cache: reads } of rows) {
    data[(Date.parse(date) - start) / day] = { date, tokens, agents };
    cache = cache !== null && reads !== null ? cache + reads : null;
  }
  const offset = (new Date(start).getUTCDay() + 6) % 7;
  const weeks = Array<number>(54).fill(0);
  const counts = new Map<string, number>();
  const timeline: TimelineDay[] = [];
  let ranking: Rank[] = [];
  const sums = Array<number>(12).fill(0);
  let total = 0,
    days = 0,
    multi = 0,
    run = 0,
    runStart = "";
  let peak: Day | undefined, streak: Streak | undefined;
  for (const [index, d] of data.entries()) {
    const { date, tokens: n, agents } = d;
    if (!n) run = 0;
    else {
      const week = Math.floor((index + offset) / 7);
      weeks[week] = (weeks[week] ?? 0) + n;
      for (const name of agents) counts.set(name, (counts.get(name) ?? 0) + 1);
      ranking = [...counts].sort((a, b) => b[1] - a[1]);
      total += n;
      days++;
      const month = Number(date.slice(5, 7)) - 1;
      sums[month] = (sums[month] ?? 0) + n;
      if (!peak || n > peak.tokens) peak = d;
      if (!run) runStart = date;
      if (++run > (streak?.days ?? 0)) streak = { days: run, start: runStart, end: date };
      if (agents.length > 1) multi++;
    }
    timeline.push({ date, active: days, multi, leaders: ranking.slice(0, 4) });
  }

  const max = Math.max(...sums),
    top = sums.indexOf(max),
    first = sums.findIndex(Boolean);
  const initial = sums[first];
  const multiplier = initial && top > first ? max / initial : null;
  const accelerator = multiplier !== null && multiplier >= 10;
  const unstoppable = (streak?.days ?? 0) >= 30;
  const title = accelerator
    ? "The Accelerator"
    : unstoppable
      ? "The Unstoppable"
      : multi > days / 3
        ? "The Multitasker"
        : ranking.length >= 3
          ? "The Explorer"
          : "Year in Code";
  const summary: Omit<Summary, "data"> = {
    year,
    end,
    days,
    total,
    cacheShare: cache !== null && total ? cache / total : null,
    multi,
    ranking,
    sums,
    title,
  };

  if (!peak || !streak)
    return {
      json: { ...summary, days: 0, cacheShare: null, peak: null, streak: null, data },
      insights: null,
    };
  const best = streak;
  const levels = data
    .map((d) => d.tokens)
    .filter(Boolean)
    .sort((a, b) => a - b);
  // Nearest-rank quartiles use one-based ranks. Ties keep the same shade.
  const thresholds = [0.25, 0.5, 0.75].map((q) => levels[Math.ceil(q * levels.length) - 1] ?? 0);
  // Only the calendar extends beyond the reporting cutoff.
  const yearDays = 1 + (Date.parse(year + "-12-31") - start) / day;
  const calendar = Array.from({ length: yearDays }, (_, i): CalendarCell => {
    const date = new Date(start + i * day);
    const d = data[i];
    return {
      week: Math.floor((i + offset) / 7),
      weekday: (i + offset) % 7,
      monthStart: date.getUTCDate() === 1 ? date.getUTCMonth() : null,
      future: !d,
      intensity: d?.tokens ? thresholds.filter((threshold) => d.tokens > threshold).length : null,
      highlight: !!d && d.date >= best.start && d.date <= best.end,
    };
  });
  const last = Number(end.slice(5, 7));
  return {
    json: { ...summary, peak: peak.date, streak, data },
    insights: {
      timeline,
      weeks,
      calendar,
      peakTokens: peak.tokens,
      top,
      max,
      first,
      multiplier,
      peakShare: max / total,
      recent:
        last >= 2
          ? {
              from: last - 2,
              to: last - 1,
              share: ((sums[last - 2] ?? 0) + (sums[last - 1] ?? 0)) / total,
            }
          : null,
    },
  };
}
