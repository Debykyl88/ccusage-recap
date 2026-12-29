import { execFileSync } from "node:child_process";
import { test, expect } from "vitest";

function day(period: string, names = ["codex"], totalTokens = names.length) {
  return {
    period,
    totalTokens,
    agents: names.map((agent) => ({ agent, totalTokens: totalTokens / names.length })),
  };
}
const march = (index: number) => "2024-03-" + String(index + 1).padStart(2, "0");
const growth = (peak: number) => [
  day("2024-09-10", ["codex"], peak),
  day("2024-03-05", ["codex"], 100),
];
const streak = (length: number) => Array.from({ length }, (_, i) => day(march(i)));
const agents = ["codex", "claude", "gemini", "cursor"];
const distinct = (count: number) =>
  agents.slice(0, count).map((agent, i) => day(march(i), [agent]));
const overlap = (count: number) =>
  Array.from({ length: 9 }, (_, i) => day(march(i), i < count ? agents.slice(0, 2) : ["codex"]));
const combined = Array.from({ length: 30 }, (_, i) => day(march(i), agents.slice(0, 3)));

export function titleCases(bin: string, cwd: string, env: NodeJS.ProcessEnv) {
  test.each([
    ["9.99×", growth(999), "Year in Code"],
    ["10×", growth(1000), "The Accelerator"],
    ["10.01×", growth(1001), "The Accelerator"],
    ["first month is peak", growth(10), "Year in Code"],
    ["29 days", streak(29), "Year in Code"],
    ["30 days", streak(30), "The Unstoppable"],
    ["31 days", streak(31), "The Unstoppable"],
    ["2 of 9 days", overlap(2), "Year in Code"],
    ["3 of 9 days", overlap(3), "Year in Code"],
    ["4 of 9 days", overlap(4), "The Multitasker"],
    ["two agents", distinct(2), "Year in Code"],
    ["three agents", distinct(3), "The Explorer"],
    ["four agents", distinct(4), "The Explorer"],
    ["one day", [day("2024-12-31")], "Year in Code"],
    ["overlap beats agent count", combined.slice(0, 1), "The Multitasker"],
    ["streak beats overlap", combined, "The Unstoppable"],
    ["growth beats streak", [...combined, day("2024-07-01", ["codex"], 900)], "The Accelerator"],
  ] as const)("installed title for %s", (_, daily, title) => {
    const run = (mode: string) =>
      execFileSync(bin, ["--year", "2024", "--stdin", mode], {
        cwd,
        env,
        encoding: "utf8",
        input: JSON.stringify({ daily }),
      });
    expect(JSON.parse(run("--json"))).toMatchObject({ title });
    expect(run("--static").split("\n")[0]).toBe("2024 / " + title + " / through 2024-12-31");
  });
}
