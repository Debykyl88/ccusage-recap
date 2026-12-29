#!/usr/bin/env node
import { parseArgs } from "node:util";
import { readDaily } from "./input.js";
import { report } from "./report.js";
import { plain } from "./format.js";
import { play } from "./playback.js";
import { canAnimate, terminal } from "./terminal.js";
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

  const period = { year, end };
  const stats = report(readDaily(Boolean(o.stdin), period), period);
  if (o.json) console.log(JSON.stringify(stats.json, null, 2));
  else if (!stats.insights) console.log("No recorded usage in " + year);
  else if (o.static || o.stdin || !canAnimate()) console.log(plain(stats));
  else play(stats, terminal);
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
