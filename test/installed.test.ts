import { analyticsCases } from "./analytics-cases.js";
import { stripVTControlCharacters } from "node:util";
import { execFileSync, spawnSync } from "node:child_process";
import {
  renameSync,
  readdirSync,
  symlinkSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { test, expect, afterAll, beforeAll } from "vitest";
import { titleCases } from "./title-cases.js";

import { syntheticHome, plainTerminal, interactive, terminalState } from "./terminal.js";

const cwd = mkdtempSync(join(tmpdir(), "recap-install-"));
const bin = join(cwd, "node_modules/.bin/ccusage-recap");
const fixture = (name: string) =>
  readFileSync(new URL("./fixtures/" + name, import.meta.url), "utf8");
const env = {
  HOME: cwd,
  CODEX_HOME: join(cwd, ".codex"),
  TZ: "UTC",
  TERM: "xterm-256color",
  PATH: dirname(process.env.RECAP_NODE || process.execPath) + ":" + process.env.PATH,
};
beforeAll(() => {
  const archive = execFileSync("npm", ["pack", "--silent", "--pack-destination", cwd], {
    encoding: "utf8",
  })
    .trim()
    .split("\n")
    .pop();
  if (!archive) throw Error("No packed archive");
  execFileSync(
    "npm",
    ["install", "--ignore-scripts", "--no-audit", "--no-fund", join(cwd, archive)],
    { cwd },
  );
}, 60000);
afterAll(() => rmSync(cwd, { recursive: true, force: true }));
analyticsCases(bin, cwd, env.PATH);
titleCases(bin, cwd, env);
test("the installed command matches the 2024 reference recap", () => {
  const run = (...args: string[]) =>
    spawnSync(bin, args, { input: fixture("daily.json"), cwd, env, encoding: "utf8" });
  const args = ["--stdin", "--year", "2024"];
  const help = run("--help");
  expect(help.status).toBe(0);
  expect(help.stdout).toContain("ccusage-recap [--year YYYY]");
  const result = run(...args, "--static");
  expect(result.status).toBe(0);
  expect(result.stdout).toBe(fixture("recap.txt"));
  const json = run(...args, "--json");
  expect(json.status).toBe(0);
  const actual: unknown = JSON.parse(json.stdout);
  const expected: unknown = JSON.parse(fixture("recap.json"));
  if (!actual || typeof actual !== "object" || !("data" in actual) || !Array.isArray(actual.data))
    throw Error("Missing calendar");
  const calendar: unknown[] = actual.data;
  expect(calendar).toHaveLength(366);
  const active = calendar.filter((day) => {
    if (!day || typeof day !== "object" || !("tokens" in day) || typeof day.tokens !== "number")
      throw Error("Invalid calendar day");
    return day.tokens > 0;
  });
  expect({ ...actual, data: active }).toEqual(expected);
  expect(run("--year", "bad").status).toBe(1);
});

const ptyTest = test.skipIf(!["linux", "darwin"].includes(process.platform));
ptyTest(
  "prints plain text immediately without interaction or motion",
  () => {
    const local = syntheticHome(env, cwd);
    const command = "./node_modules/.bin/ccusage-recap --year 2024";
    for (const [flags, size, extra] of [
      ["--static", "25 cols 76", {}],
      ["< /dev/null", "25 cols 76", {}],
      ["| cat", "25 cols 76", {}],
      ["", "25 cols 75", {}],
      ["", "24 cols 76", {}],
      ["", "25 cols 76", { CI: "1" }],
      ["", "25 cols 76", { TERM: "dumb" }],
      ["", "25 cols 76", { NO_COLOR: "" }],
      ["", "25 cols 76", { NO_MOTION: "" }],
    ] as const) {
      const output = plainTerminal(
        cwd,
        { ...local, ...extra },
        `stty rows ${size} && ${command} ${flags}`,
      );
      expect(output).toContain("Tokens  15");
      expect(output).toMatch(/codex on 1 of 1 active day$/m);
      expect(output).not.toContain("\x1b");
    }
    const json = plainTerminal(
      cwd,
      { ...local, NO_COLOR: "1" },
      `stty rows 25 cols 76 && ${command} --static --json`,
    );
    expect(JSON.parse(json)).toMatchObject({ total: 15 });
  },
  30000,
);

function expectRestored(output: string) {
  expect(output).toMatch(/shell-ok\s+received:shell-ok/);
  expect(terminalState(output)).toEqual({ visible: true, colored: false });
}
ptyTest.each(["Q", "\x03", "SIGINT", "SIGTERM", "SIGHUP", "resize"])(
  "restores the terminal after %s",
  async (action) => {
    const output = await interactive(cwd, syntheticHome(env, cwd), bin, [["SPACE pause", action]]);
    expectRestored(output);
  },
  10000,
);

ptyTest(
  "plays the six scenes from synthetic local history",
  async () => {
    const local = syntheticHome(env, cwd);
    const json: unknown = JSON.parse(
      execFileSync(bin, ["--year", "2024", "--json"], { cwd, env: local, encoding: "utf8" }),
    );
    expect(json).toMatchObject({
      total: 15,
      days: 1,
      peak: "2024-02-29",
      ranking: [["codex", 1]],
      multi: 0,
    });
    const output = await interactive(cwd, local, bin, [
      ["YOUR YEAR IN AI", " \x1b[C"],
      // Hold longer than Rhythm would play. Left must still return to the intro.
      ["YOUR RHYTHM", "\x1b[D", 6],
      ["YOUR YEAR IN AI", " "],
    ]);
    expectRestored(output);
    const visible = stripVTControlCharacters(output);
    const rows = visible.split(/[\r\n]+/);
    expect(rows.every((row) => row.length <= 76)).toBe(true);
    let previous = -1;
    for (const title of [
      "YOUR YEAR IN AI",
      "YOUR RHYTHM",
      "YOUR YEAR IN AI",
      "YOUR RHYTHM",
      "YOUR EVOLUTION",
      "YOUR COMPANIONS",
      "YOUR PERSONALITY",
      "YEAR IN REVIEW",
    ]) {
      const position = visible.indexOf(title, previous + 1);
      expect(position, output.slice(-350)).toBeGreaterThan(previous);
      previous = position;
    }
    const reveal = visible.slice(
      visible.indexOf("YOUR PERSONALITY"),
      visible.indexOf("YEAR IN REVIEW"),
    );
    expect(reveal).toContain("Y E A R   I N   C O D E");
    expect(reveal).toContain("1 active day   /   15 tokens");
    const card = visible.slice(visible.lastIndexOf("YEAR IN REVIEW"));
    expect(card).toMatch(/2024 +\/ +YEAR IN CODE/);
    expect(card).toMatch(/Tokens +15/);
    expect(card).toMatch(/Active days +1/);
    expect(card).toMatch(/Peak day +FEB 29 +\/ +15/);
    expect(card).toContain("codex on 1 of 1 active day");
    expect(card).toMatch(/Multiple agents +0 days/);
  },
  50000,
);

test("a missing agent count does not discard the recorded agents", () => {
  const result = spawnSync(bin, ["--stdin", "--year", "2024"], {
    cwd,
    env,
    encoding: "utf8",
    input: JSON.stringify({
      daily: [
        {
          period: "2024-01-01",
          totalTokens: 5,
          agents: [{ agent: "codex", totalTokens: 5 }, { agent: "claude" }],
        },
      ],
    }),
  });
  expect(result.status).toBe(0);
  expect(result.stdout).toContain("codex on 1 of 1 active day");
  expect(result.stdout).not.toContain("claude");
});

const privateMarker = "SECRET-PROJECT";
function runInstalled(args: string[], input = "") {
  return spawnSync(bin, args, { cwd, env, encoding: "utf8", input });
}

function expectFailure(result: ReturnType<typeof runInstalled>, message: RegExp) {
  expect(result.status).toBe(1);
  expect(result.stdout).toBe("");
  expect(result.stderr).toMatch(message);
  expect(result.stderr).not.toContain(privateMarker);
  expect(result.stderr).not.toContain(cwd);
}

test("invalid documents and arguments never echo private input", () => {
  for (const input of [privateMarker, '{"daily":[]} {}', "{}"]) {
    expectFailure(runInstalled(["--stdin", "--json"], input), /JSON|daily/);
  }
  for (const year of ["0999", "10000", "2e3", "2024 ", "--" + privateMarker]) {
    expectFailure(runInstalled(["--year", year]), /--year/);
  }
});

const importedDay = {
  period: "2024-02-29",
  totalTokens: 5,
  agents: [{ agent: "codex", totalTokens: 5 }],
};
test("invalid dates, totals and breakdowns fail before writing a report", () => {
  const invalid: [unknown[], RegExp][] = [
    [[{ ...importedDay, period: "2024-02-30" }], /calendar/],
    [[{ ...importedDay, period: "2023-02-29" }], /calendar/],
    [[importedDay, importedDay], /duplicate/],
    [[{ ...importedDay, totalTokens: -1 }], /token/],
    [[{ ...importedDay, totalTokens: "5" }], /token/],
    [[{ ...importedDay, totalTokens: 1.5 }], /token/],
    [[{ ...importedDay, totalTokens: Number.MAX_SAFE_INTEGER + 1 }], /token/],
    [
      [importedDay, { ...importedDay, period: "2024-04-01", totalTokens: Number.MAX_SAFE_INTEGER }],
      /token/,
    ],
    [[{ ...importedDay, cacheReadTokens: 6 }], /cache/],
    [[{ ...importedDay, cacheReadTokens: -1 }], /cache/],
    [[{ ...importedDay, agents: undefined }], /--by-agent/],
    [[{ ...importedDay, agents: [] }], /--by-agent/],
    [[{ ...importedDay, agents: [{}] }], /--by-agent/],
    [[{ ...importedDay, agents: [{ agent: "codex", totalTokens: 0 }] }], /--by-agent/],
    [[{ ...importedDay, agents: [{ agent: "codex", totalTokens: -1 }] }], /token/],
    [[{ ...importedDay, agents: [{ agent: privateMarker + "\n", totalTokens: 1 }] }], /agent/],
  ];
  for (const [daily, error] of invalid) {
    expectFailure(
      runInstalled(
        ["--stdin", "--year", "2024", "--json"],
        JSON.stringify({ daily, privateMarker }),
      ),
      error,
    );
  }
});

test("help and stdin bypass ccusage and dependency failures stay private", () => {
  const launcher = join(cwd, "node_modules/ccusage/src/cli.js");
  const backup = launcher + ".saved";
  renameSync(launcher, backup);
  try {
    const args = ["--year", "2024", "--json"];
    expectFailure(runInstalled(args), /reinstall/i);
    const imported = runInstalled([...args, "--stdin"], fixture("daily.json"));
    expect(imported.status).toBe(0);
    expect(JSON.parse(imported.stdout)).toMatchObject({ total: 105 });
    const marker = join(cwd, "launched");
    writeFileSync(
      launcher,
      `import { writeFileSync } from "node:fs";
      writeFileSync("launched","");
      console.error("${privateMarker}");
      console.log("${privateMarker}");
      process.exitCode = 1;`,
    );
    expect(runInstalled(["--help"]).status).toBe(0);
    expect(runInstalled([...args, "--stdin"], fixture("daily.json")).stdout).toBe(imported.stdout);
    expect(readdirSync(cwd)).not.toContain("launched");
    expectFailure(runInstalled(args), /ccusage failed/i);
    expect(readFileSync(marker, "utf8")).toBe("");
  } finally {
    renameSync(backup, launcher);
  }
});

test("empty history succeeds in text and JSON wins over static", () => {
  const old = { ...importedDay, period: "2023-01-01" };
  const input = JSON.stringify({ daily: [old, old, { period: "2024-01-01", totalTokens: 0 }] });
  const args = ["--stdin", "--year", "2024"];
  const text = runInstalled(args, input);
  expect(text.status).toBe(0);
  expect(text.stdout.trim()).toBe("No recorded usage in 2024");
  const json = runInstalled([...args, "--static", "--json"], input);
  expect(json.status).toBe(0);
  expect(JSON.parse(json.stdout)).toMatchObject({
    days: 0,
    total: 0,
    ranking: [],
    multi: 0,
    peak: null,
    streak: null,
    cacheShare: null,
    sums: Array(12).fill(0),
  });
});

test("the archive ships only runtime modules and package metadata", () => {
  const archive = readdirSync(cwd).find((name) => name.endsWith(".tgz"));
  if (!archive) throw Error("Missing package");
  const files = execFileSync("tar", ["-tzf", archive], { cwd, encoding: "utf8" })
    .trim()
    .split("\n");
  expect(files.sort()).toEqual(
    [
      "package/LICENSE",
      "package/README.md",
      "package/package.json",
      ...[
        "awards",
        "charts",
        "cli",
        "format",
        "frame",
        "input",
        "playback",
        "report",
        "scenes",
        "terminal",
      ].map((name) => "package/dist/" + name + ".js"),
    ].sort(),
  );
});

test("offline local usage matches the installed ccusage combined daily export", () => {
  const home = mkdtempSync(join(cwd, "home-"));
  const path = mkdtempSync(join(cwd, "bin-"));
  symlinkSync(process.env.RECAP_NODE || process.execPath, join(path, "node"));
  const isolated = { HOME: home, TZ: "Asia/Bangkok", PATH: path };
  const project = join(home, ".claude/projects/synthetic");
  mkdirSync(project, { recursive: true });
  const timestamps = [
    "2023-12-31T16:59:59Z",
    "2023-12-31T17:00:00Z",
    "2024-12-31T16:59:59Z",
    "2024-12-31T17:00:00Z",
  ];
  const event = (timestamp: string, i: number) =>
    JSON.stringify({
      timestamp,
      type: "assistant",
      requestId: "request-" + i,
      message: {
        id: "msg-" + i,
        model: "claude-opus-4",
        usage: {
          input_tokens: 10,
          output_tokens: 5,
          cache_read_input_tokens: 2,
          cache_creation_input_tokens: 0,
        },
      },
    });
  writeFileSync(join(project, "synthetic.jsonl"), timestamps.map(event).join("\n") + "\n");
  const files = readdirSync(home, { recursive: true });
  const options = { cwd: home, env: isolated, encoding: "utf8" } as const;
  const args = ["--year", "2024", "--json"];
  // Trace only the installed report, following the ccusage launcher and native child.
  const trace = join(cwd, "network.trace");
  const local = process.env.RECAP_STRACE
    ? execFileSync(
        process.env.RECAP_STRACE,
        ["-f", "-qq", "-e", "trace=%network", "-o", trace, bin, ...args],
        options,
      )
    : execFileSync(bin, args, options);
  if (process.env.RECAP_STRACE) {
    expect(readFileSync(trace, "utf8")).not.toMatch(
      /(?:connect|sendto|sendmsg|sendmmsg)\(.*AF_INET/,
    );
  }
  expect(readdirSync(home, { recursive: true })).toEqual(files);
  expect(JSON.parse(local)).toMatchObject({
    days: 2,
    total: 34,
    peak: "2024-01-01",
    ranking: [["claude", 2]],
  });
  const daily = execFileSync(
    join(cwd, "node_modules/.bin/ccusage"),
    [
      "daily",
      "--offline",
      "--by-agent",
      "--json",
      "--no-cost",
      "--since",
      "2024-01-01",
      "--until",
      "2024-12-31",
      "--timezone",
      isolated.TZ,
    ],
    options,
  );
  expect(JSON.parse(daily)).toMatchObject({
    daily: ["2024-01-01", "2024-12-31"].map((period) => ({
      period,
      agent: "all",
      totalTokens: 17,
      cacheReadTokens: 2,
      agents: [{ agent: "claude", totalTokens: 17 }],
    })),
  });
  expect(execFileSync(bin, [...args, "--stdin"], { ...options, input: daily })).toBe(local);

  const current = event(new Date().toISOString(), 0);
  writeFileSync(join(project, "synthetic.jsonl"), current + "\n");
  const recap = execFileSync(bin, [], options);
  expect(recap).toMatch(/Tokens +17/);
  expect(recap).toContain("claude on 1 of 1 active day");
  expect(readdirSync(home, { recursive: true })).toEqual(files);
});
