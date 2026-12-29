interface Day {
  date: string;
  tokens: number;
  agents: string[];
}
interface Summary {
  year: number;
  end: string;
  days: number;
  total: number;
  cacheShare: number | null;
  multi: number;
  ranking: [string, number][];
  sums: number[];
  title: string;
  data: Day[];
}
export type ActiveReport = Summary & {
  peak: string;
  streak: { days: number; start: string; end: string };
};
type Report = ActiveReport | (Summary & { peak: null; streak: null; cacheShare: null; days: 0 });

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function list(value: unknown): value is unknown[] {
  return Array.isArray(value);
}
function count(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function activeAgents(value: unknown): string[] {
  if (!list(value)) throw Error("Use ccusage daily --by-agent --json");
  const names = new Set<string>();
  for (const item of value) {
    if (!record(item)) throw Error("Invalid agent entry");
    if (item.totalTokens == null) continue;
    if (!count(item.totalTokens)) throw Error("Invalid agent token count");
    if (!item.totalTokens) continue;
    if (typeof item.agent !== "string" || !/^[a-z0-9_-]{1,40}$/i.test(item.agent))
      throw Error("Invalid agent name");
    names.add(item.agent);
  }
  return [...names];
}
export function rankAgents(days: readonly Day[]) {
  const counts = new Map<string, number>();
  for (const { agents } of days) {
    for (const name of agents) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}
export function parseReport(raw: string, year: number, end: string): Report {
  const input: unknown = JSON.parse(raw);
  if (!record(input)) throw Error("Expected a daily array");
  return report(input.daily, year, end);
}
export function report(rows: unknown, year: number, end = year + "-12-31"): Report {
  if (!list(rows)) throw Error("Expected a daily array");
  const start = Date.parse(year + "-01-01"),
    day = 86400000;
  const data: Day[] = Array.from({ length: 1 + (Date.parse(end) - start) / day }, (_, i) => ({
    date: new Date(start + i * day).toISOString().slice(0, 10),
    tokens: 0,
    agents: [],
  }));
  let cache: number | null = 0;
  const seen = new Set<string>();
  for (const row of rows) {
    if (!record(row)) throw Error("Expected daily rows with ISO dates and token counts");
    const { period, date = period, totalTokens: n, agents, cacheReadTokens: c } = row;
    if (typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date) || !count(n))
      throw Error("Expected daily rows with ISO dates and token counts");
    if (!date.startsWith(year + "-") || date > end) continue;
    const d = data[(Date.parse(date) - start) / day];
    if (!d || d.date !== date || seen.has(date)) throw Error("Invalid or duplicate calendar day");
    seen.add(date);
    if (!n) continue;
    d.tokens = n;
    cache = cache !== null && count(c) ? cache + c : null;
    d.agents = activeAgents(agents);
  }
  const sums = Array<number>(12).fill(0);
  let total = 0,
    days = 0,
    multi = 0,
    run = 0,
    runStart = "";
  let peak: Day | undefined, streak: ActiveReport["streak"] | undefined;
  for (const d of data) {
    const { date, tokens: n, agents } = d;
    if (!n) {
      run = 0;
      continue;
    }
    total += n;
    days++;
    const month = Number(date.slice(5, 7)) - 1;
    sums[month] = (sums[month] ?? 0) + n;
    if (!peak || n > peak.tokens) peak = d;
    if (!run) runStart = date;
    if (++run > (streak?.days ?? 0)) streak = { days: run, start: runStart, end: date };
    if (agents.length > 1) multi++;
  }
  const ranking = rankAgents(data);
  const max = Math.max(...sums),
    first = sums.find(Boolean),
    top = sums.indexOf(max);
  const title =
    first && top > sums.indexOf(first) && max / first >= 10
      ? "The Accelerator"
      : (streak?.days ?? 0) >= 30
        ? "The Unstoppable"
        : multi > days / 3
          ? "The Multitasker"
          : ranking.length >= 3
            ? "The Explorer"
            : "Year in Code";
  const summary = {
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
    return { ...summary, days: 0, cacheShare: null, peak: null, streak: null, data };
  return { ...summary, peak: peak.date, streak, data };
}
