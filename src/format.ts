import type { ActiveReport } from "./report.js";
export const months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
export const short = (n: number) =>
  n >= 1e9 ? (n / 1e9).toFixed(2) + "B" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : fmt(n);
export const pct = (n: number) => (100 * n).toFixed(1) + "%";
export const label = (d: string) => months[+d.slice(5, 7) - 1] + " " + d.slice(8);

export function dayCount(n: number, active = false) {
  return fmt(n) + (active ? " active" : "") + (n === 1 ? " day" : " days");
}

function growthLabel(multiplier: number) {
  // Do not imply that a near miss qualifies for The Accelerator.
  if (multiplier < 10 && multiplier.toFixed(1) === "10.0") {
    const precise = multiplier.toFixed(2);
    return precise === "10.00" ? "<10" : precise;
  }
  return multiplier.toFixed(1);
}

export function captions({ json, insights }: ActiveReport) {
  const { days, total, ranking, multi, streak, peak, cacheShare } = json;
  const { top, first, peakShare, multiplier, peakTokens } = insights;
  const ratio =
    multiplier !== null
      ? months[top] + " reached " + growthLabel(multiplier) + "× the volume of " + months[first]
      : months[top] + " accounted for " + pct(peakShare) + " of tokens";
  const cache =
    cacheShare === null
      ? "Cache reads unavailable"
      : pct(cacheShare) + " of tokens were cache reads";
  const best = dayCount(streak.days) + "   /   " + label(streak.start) + " — " + label(streak.end);
  const lead = ranking[0],
    leader = lead
      ? lead[0] + " on " + lead[1] + " of " + dayCount(days, true)
      : "Agent details unavailable";
  const facts: [string, string][] = [
    ["Tokens", fmt(total)],
    ["Cache reads", cacheShare === null ? "unavailable" : pct(cacheShare)],
    ["Active days", String(days)],
    ["Longest streak", best],
    ["Peak day", label(peak) + "   /   " + short(peakTokens)],
    ["Top agent", leader],
    ["Multiple agents", dayCount(multi)],
  ];

  const active = dayCount(days, true);
  const evidence: Record<ActiveReport["json"]["title"], string> = {
    "The Accelerator": ratio,
    "The Unstoppable":
      streak.days +
      " consecutive active days   /   " +
      label(streak.start) +
      " — " +
      label(streak.end),
    "The Multitasker": "Multiple agents on " + multi + " of " + active,
    "The Explorer": ranking.length + " distinct agents across " + active,
    "Year in Code": active + "   /   " + fmt(total) + (total === 1 ? " token" : " tokens"),
  };
  return { facts, ratio, cache, leader, evidence: evidence[json.title] };
}
export function plain(report: ActiveReport) {
  const { year, title, end, ranking } = report.json;
  const { facts, ratio } = captions(report);
  return [
    year + " / " + title + " / through " + end,
    ...facts.map(([k, v]) => k + "  " + v),
    ratio,
    ...ranking.map(([name, n]) => name + "  " + dayCount(n)),
  ].join("\n");
}
