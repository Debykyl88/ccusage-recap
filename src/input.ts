import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";

import { readFileSync } from "node:fs";

import type { Period, DailyRecord } from "./report.js";
export function readDaily(stdin: boolean, period: Period) {
  const { year, end } = period;
  const raw = stdin
    ? readFileSync(0, "utf8")
    : execFileSync(
        process.execPath,
        [
          createRequire(import.meta.url).resolve("ccusage/src/cli.js"),
          "daily",
          "--by-agent",
          "--offline",
          "--no-cost",
          "--json",
          "--since",
          year + "-01-01",
          "--until",
          end,
          "--timezone",
          Intl.DateTimeFormat().resolvedOptions().timeZone,
        ],
        {
          encoding: "utf8",
          maxBuffer: 128 * 1024 * 1024,
          stdio: ["ignore", "pipe", "inherit"],
        },
      );

  return parseDaily(raw, period);
}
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

export function parseDaily(raw: string, { year, end }: Period): DailyRecord[] {
  const input: unknown = JSON.parse(raw);
  if (!record(input) || !list(input.daily)) throw Error("Expected a daily array");
  const records: DailyRecord[] = [];
  const seen = new Set<string>();
  for (const row of input.daily) {
    if (!record(row)) throw Error("Expected daily rows with ISO dates and token counts");
    const { period, date = period, totalTokens: n, agents, cacheReadTokens: c } = row;
    if (typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date) || !count(n))
      throw Error("Expected daily rows with ISO dates and token counts");
    if (!date.startsWith(year + "-") || date > end) continue;

    const stamp = Date.parse(date);
    if (
      !Number.isFinite(stamp) ||
      new Date(stamp).toISOString().slice(0, 10) !== date ||
      seen.has(date)
    )
      throw Error("Invalid or duplicate calendar day");
    seen.add(date);
    if (n)
      records.push({ date, tokens: n, agents: activeAgents(agents), cache: count(c) ? c : null });
  }
  return records;
}
