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
const combined = Array.from({ length: 30 }, (_, i) => day(march(i), agents.slice(0, 2)));

export function titleCases(bin: string, cwd: string, env: NodeJS.ProcessEnv) {
  const recap = (daily: unknown[]) =>
    JSON.parse(
      execFileSync(bin, ["--year", "2024", "--stdin", "--json"], {
        cwd,
        env,
        encoding: "utf8",
        input: JSON.stringify({ daily }),
      }),
    );
  test("a tokenmaxxer sees three different highlights and all other earned awards", () => {
    const daily = Array.from({ length: 64 }, (_, i) =>
      day(
        new Date(Date.UTC(2024, 9, 1 + i)).toISOString().slice(0, 10),
        ["codex"],
        i === 0 ? 1_000_000 : 1_000_000_001,
      ),
    );
    const result = recap([day("2024-01-03"), ...daily]);
    expect(result.title).toBe("The Tokenmaxxer");
    expect(result.personality.tagline).toBe("The tokens must flow.");
    expect(result.highlights).toEqual(["The Token Billionaire", "Locked In", "The Hockey Stick"]);
    expect(result.achievements.map((a: { name: string }) => a.name)).toContain("The 10x Developer");
  });
  const calendar = (start: number, count: number, step = 1) =>
    Array.from({ length: count }, (_, i) =>
      new Date(Date.UTC(2024, 0, start + i * step)).toISOString().slice(0, 10),
    );
  const daily = (count: number, start = 1) => calendar(start, count).map((date) => day(date));
  const names = (rows: unknown[]) => {
    const result = recap(rows);
    const all = [result.personality, ...result.achievements].filter(Boolean);
    const titles = all.map((a) => a.name);
    expect(new Set(titles).size).toBe(titles.length);
    expect(result.highlights.length).toBeLessThanOrEqual(3);
    for (const a of all) {
      expect(a.tagline).toBeTruthy();
      expect(a.evidence).toBeTruthy();
      if (result.highlights.includes(a.name))
        expect(a.name.length + a.evidence.length).toBeLessThan(70);
    }
    return titles;
  };
  test("strict token and cache thresholds exclude incomplete coverage", () => {
    const volume = (tokens: number, cached: number) => ({
      ...day(march(0), ["codex"], tokens),
      cacheReadTokens: cached,
    });
    expect(names([volume(1e10, 1e9)])).not.toContain("The Tokenmaxxer");
    expect(names([volume(1e9, 950_000_000)])).toEqual(["Year in Code", "The Friday Deployer"]);
    expect(names([volume(1e8, 95_000_001)])).toContain("The Cache Lord");
    expect(names([volume(2e9, 1_980_000_000)])).toEqual(
      expect.arrayContaining([
        "The Cache Me Outside",
        "The Cache Lord",
        "The Context Hoarder",
        "The Token Billionaire",
      ]),
    );
    expect(names([volume(2e9, 2e9), day(march(1))]).join()).not.toMatch(/Cache|Hoarder/);
  });
  test("a comeback requires recorded activity on both sides of the gap", () => {
    expect(names(daily(7, 32))).not.toContain("We Are So Back");
    expect(names([...daily(1), ...daily(7, 31)])).not.toContain("We Are So Back");
    expect(names([...daily(1), ...daily(7, 32)])).toContain("We Are So Back");
  });
  test("calendar, streak and loyalty awards accumulate", () => {
    expect(names(daily(49))).not.toContain("The Monogamist");
    expect(names(daily(50))).toContain("The Monogamist");
    expect(names(daily(100, 183))).toEqual(
      expect.arrayContaining([
        "The Stealth Founder",
        "The Solo Founder",
        "The Main Character",
        "Touch Grass",
        "Locked In",
      ]),
    );
    expect(names(daily(365))).toEqual(
      expect.arrayContaining(["The Final Boss", "The Consistency Enjoyer", "The Daily Driver"]),
    );
    expect(names(daily(364))).not.toContain("The Final Boss");
  });
  test("weekends count distinct Saturday and Sunday pairs", () => {
    const saturdays = calendar(6, 10, 7).map((date) => day(date));
    expect(names(saturdays)).toContain("The Side Quest Enjoyer");
    expect(names([...saturdays, ...calendar(7, 10, 7).map((date) => day(date))])).toContain(
      "The Weekend Warrior",
    );
    expect(names([...saturdays, ...calendar(1, 10, 7).map((date) => day(date))])).not.toContain(
      "The Weekend Warrior",
    );
  });
  test("daily and monthly leader changes require unique winners", () => {
    const changes = ["01", "02", "03", "04", "08"].map((m, i) =>
      day("2024-" + m + "-01", [i % 2 ? "a" : "b"]),
    );
    expect(names(changes)).toContain("The Pivot Master");
    expect(names([day("2024-01-01", ["a"]), day("2024-12-01", ["b"])])).toContain("The Plot Twist");
    expect(names([day("2024-01-01", ["a", "b"]), day("2024-12-01", ["b"])])).not.toContain(
      "The Plot Twist",
    );
    expect(names([...distinct(4), day(march(4), ["fifth"])])).toEqual(
      expect.arrayContaining(["The Model Tourist", "The Agent Whisperer"]),
    );
    const trio = calendar(1, 200).map((date) => day(date, agents.slice(0, 3), 6_000_000));
    expect(names(trio.slice(0, 4))).not.toContain("The Orchestrator");
    expect(names(trio)).toEqual(
      expect.arrayContaining([
        "The Orchestrator",
        "The Polyglot",
        "The AI Maximalist",
        "The Power User",
      ]),
    );
  });
  test("month growth, quarter growth and volume concentration are distinct", () => {
    const months = [1, 2, 4, 8, 10, 12].map((n, i) => day("2024-0" + (i + 1) + "-01", ["a"], n));
    expect(names(months)).toEqual(
      expect.arrayContaining(["The 10x Developer", "The Compounder", "The Blitzscaler"]),
    );
    expect(names([day("2024-07-01"), day("2024-12-01", ["a"], 10)])).toEqual(
      expect.arrayContaining(["The Comeback Kid", "The Endgame"]),
    );
    expect(names([day("2024-12-31")])).not.toContain("The Endgame");
    expect(names([...daily(10), day(march(0), ["codex"], 1000)])).toEqual(
      expect.arrayContaining([
        "The Unhinged",
        "The Burst Mode",
        "The Hockey Stick",
        "The Friday Deployer",
      ]),
    );
  });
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
    ["overlap beats agent count", [day(march(0), agents.slice(0, 3))], "The Multitasker"],
    ["streak beats overlap", combined, "The Unstoppable"],
    [
      "growth beats streak",
      [...combined, ...calendar(183, 4).map((date) => day(date, ["codex"], 150))],
      "The Accelerator",
    ],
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
