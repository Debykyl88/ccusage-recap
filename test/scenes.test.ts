import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { parseDaily } from "../src/input.js";
import { report } from "../src/report.js";
import { scenes } from "../src/scenes.js";
const raw = readFileSync(new URL("./fixtures/daily.json", import.meta.url), "utf8");
const period = { year: 2024, end: "2024-12-31" };
const stats = report(parseDaily(raw, period), period);

const viewport = { width: 76, height: 25 };
test("all six scenes replay the prototype with sparse history", () => {
  if (!stats.insights) throw Error("Expected activity");
  expect(scenes.map((s) => s.id)).toEqual([
    "intro",
    "rhythm",
    "evolution",
    "companions",
    "personality",
    "summary",
  ]);
  for (const scene of scenes) {
    const frame = scene.render(stats, 0.9, viewport);
    expect(scene.render(stats, 0.9, viewport)).toEqual(frame);
    const text =
      frame
        .map((row) =>
          row
            .map((cell) => cell[1])
            .join("")
            .trimEnd(),
        )
        .join("\n") + "\n";
    expect(text).toEqual(
      readFileSync(new URL("./golden/" + scene.id + ".txt", import.meta.url), "utf8"),
    );
    if (scene.id === "rhythm")
      expect(
        frame
          .slice(7, 14)
          .flat()
          .filter(([color, char]) => color === 2 && char === "█"),
      ).toHaveLength(2);
  }
});

test("a partial-year timeline reveals only agents and overlap reached so far", () => {
  const cutoff = { year: 2024, end: "2024-03-01" };
  const partial = report(parseDaily(raw, cutoff), cutoff);
  if (!partial.insights) throw Error("Expected activity");
  const scene = scenes.find((scene) => scene.id === "companions");
  if (!scene) throw Error("Missing companions");
  const visible = (progress: number) =>
    scene
      .render(partial, progress, viewport)
      .map((row) => row.map(([, glyph]) => glyph).join(""))
      .join("\n");
  const final = visible(0.9);
  expect(final).toContain("codex on 2 of 2 active days");
  expect(final).toMatch(/1 days? with more than one agent/);
  const early = visible(0.25);
  expect(early).not.toContain("codex");
  expect(early).toContain("0 days with more than one agent");
  expect(visible(0.9)).toEqual(final);
});
