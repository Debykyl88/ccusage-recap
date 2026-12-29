#!/usr/bin/env node
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { readFileSync } from "node:fs";
import { parseReport } from "./report.js";
import { show } from "./show.js";
try {
  const { values: o } = parseArgs({
    options: {
      year: { type: "string" },
      json: { type: "boolean" },
      static: { type: "boolean" },
      stdin: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (o.help) {
    console.log(
      "ccusage-recap [--year YYYY] [--json | --static] [--stdin]\nReads local ccusage data offline. Use --stdin for daily --by-agent --json.",
    );
    process.exit(0);
  }
  const now = new Date(),
    year = Number(o.year ?? now.getFullYear());
  if (!Number.isInteger(year) || year < 1000 || year > 9999 || (o.year && String(year) !== o.year))
    throw Error("Expected --year YYYY");
  const end =
    year === now.getFullYear() ? new Intl.DateTimeFormat("sv-SE").format(now) : year + "-12-31";
  const raw = o.stdin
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
  const stats = parseReport(raw, year, end);
  if (o.json) console.log(JSON.stringify(stats, null, 2));
  else if (stats.peak === null) console.log("No recorded usage in " + year);
  else show(stats, o.static);
} catch (e) {
  console.error(
    "ccusage-recap: " +
      (e instanceof Error && "status" in e && e.status
        ? "ccusage failed with status " + e.status
        : e instanceof Error
          ? e.message
          : "Unexpected failure"),
  );
  process.exitCode = 1;
}
