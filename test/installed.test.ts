import { analyticsCases } from "./analytics-cases.js";
import { stripVTControlCharacters } from "node:util";
import { execFileSync, spawnSync, spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { test, expect, afterAll, beforeAll } from "vitest";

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
test("the installed command reproduces the 2024 prototype", () => {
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

// A real PTY exercises the interactive path the static fixtures cannot reach.
test.skipIf(!["linux", "darwin"].includes(process.platform))(
  "plays the six scenes from synthetic local history",
  async () => {
    const sessions = join(env.CODEX_HOME, "sessions/2024/02/29");
    mkdirSync(sessions, { recursive: true });
    const timestamp = "2024-02-29T12:00:00Z";
    const events = [
      { type: "session_meta", payload: { id: "synthetic" } },
      { type: "turn_context", payload: { model: "gpt-5" } },
      {
        type: "event_msg",
        payload: {
          type: "token_count",
          info: {
            last_token_usage: {
              input_tokens: 10,
              cached_input_tokens: 2,
              output_tokens: 5,
              total_tokens: 15,
            },
          },
        },
      },
    ];
    writeFileSync(
      join(sessions, "rollout-2024-02-29-synthetic.jsonl"),
      events.map((event) => JSON.stringify({ timestamp, ...event })).join("\n") + "\n",
    );
    const json: unknown = JSON.parse(
      execFileSync(bin, ["--year", "2024", "--json"], { cwd, env, encoding: "utf8" }),
    );
    expect(json).toMatchObject({
      total: 15,
      days: 1,
      peak: "2024-02-29",
      ranking: [["codex", 1]],
      multi: 0,
    });
    const command = "stty rows 30 cols 90 && exec ./node_modules/.bin/ccusage-recap --year 2024";
    const args = [
      "-c",
      "import os, pty, sys; sys.exit(os.waitstatus_to_exitcode(pty.spawn(sys.argv[1:])))",
      "sh",
      "-c",
      command,
    ];
    const output = await new Promise<string>((resolve, reject) => {
      const child = spawn("python3", args, { cwd, env, timeout: 40000 });
      let text = "";
      const steps: [string, string][] = [
        ["YOUR YEAR IN AI", " \x1b[C"],
        ["YOUR RHYTHM", "\x1b[D"],
        ["YOUR YEAR IN AI", " "],
      ];
      let offset = 0;
      child.stdout.setEncoding("utf8").on("data", (chunk) => {
        text += chunk;
        const step = steps[0];
        if (step && text.indexOf(step[0], offset) >= 0) {
          offset = text.length;
          child.stdin.write(step[1]);
          steps.shift();
        }
      });
      child.stderr.on("data", (chunk) => {
        text += chunk;
      });
      child.on("error", reject);
      child.on("close", (code) => (code === 0 ? resolve(text) : reject(Error(text.slice(-500)))));
    });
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
      const position = output.indexOf(title, previous + 1);
      expect(position, output.slice(-350)).toBeGreaterThan(previous);
      previous = position;
    }
    const card = stripVTControlCharacters(output.slice(output.lastIndexOf("YEAR IN REVIEW")));
    expect(card).toMatch(/Tokens +15/);
    expect(card).toMatch(/Active days +1/);
    expect(card).toMatch(/Peak day +FEB 29 +\/ +15/);
    expect(card).toContain("codex on 1 of 1 active days");
    expect(card).toMatch(/Multiple agents +0 days/);
  },
  45000,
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
  expect(result.stdout).toContain("codex on 1 of 1 active days");
  expect(result.stdout).not.toContain("claude");
});
