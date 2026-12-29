import { playback } from "../src/playback.js";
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
  const early: Record<string, number> = {
    intro: 0.25,
    rhythm: 0.16,
    evolution: 0.12,
    companions: 0.1,
    personality: 0.1,
    summary: 0.07,
  };
  for (const scene of scenes) {
    for (const [suffix, progress] of [
      ["-early", early[scene.id]],
      ["", 0.9],
    ] as const) {
      if (progress === undefined) throw Error("Missing sample for " + scene.id);
      const frame = scene.render(stats, progress, viewport);
      expect(scene.render(stats, progress, viewport)).toEqual(frame);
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
        readFileSync(new URL("./golden/" + scene.id + suffix + ".txt", import.meta.url), "utf8"),
      );
      if (scene.id === "rhythm")
        expect(
          frame
            .slice(8, 15)
            .flat()
            .filter(([color, char]) => color === "orange" && char === "◆"),
        ).toHaveLength(suffix ? 0 : 2);
    }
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

test("right from the final card wraps to the intro even when paused", () => {
  if (!stats.insights) throw Error("Expected activity");
  const player = playback(stats, viewport);
  player.control("pause");
  const start = player.frame();
  for (let i = 1; i < scenes.length; i++) player.control("next");
  expect(player.frame()).not.toEqual(start);
  player.control("next");
  player.advance(2);
  expect(player.frame()).toEqual(start);
});

test("four distinct active days occupy all four intensity bands before the streak highlight", () => {
  const daily = [1, 2, 3, 4].map((n) => ({
    period: "2024-01-0" + n,
    totalTokens: n,
    agents: [{ agent: "codex", totalTokens: n }],
  }));
  const sample = report(parseDaily(JSON.stringify({ daily }), period), period);
  const rhythm = scenes.find((s) => s.id === "rhythm");
  if (!sample.insights || !rhythm) throw Error("Missing calendar");
  const frame = rhythm.render(sample, 0.4, viewport);
  const days = frame.slice(8, 12).map((row) => row[13]);
  expect(days.map((cell) => cell?.[1]).join("")).toBe("▪▪▪▪");
  expect(new Set(days.map((cell) => cell?.[0])).size).toBe(4);
  expect(frame[16]?.slice(27, 31)).toEqual(days);
});

test("a partial February reports the two available months and the exact cutoff", () => {
  const period = { year: 2024, end: "2024-02-19" };
  const daily = ["2024-01-01", "2024-02-19", "2024-02-20"].map((date) => ({
    date,
    totalTokens: 7,
    agents: [{ agent: "codex", totalTokens: 7 }],
  }));
  const sample = report(parseDaily(JSON.stringify({ daily }), period), period);
  if (!sample.insights) throw Error("Missing data");
  const evolution = scenes.find((s) => s.id === "evolution");
  if (!evolution) throw Error("Missing evolution");
  const text = evolution
    .render(sample, 0.92, viewport)
    .map((row) => row.map((cell) => cell[1]).join(""))
    .join("\n");
  expect(text).toContain("JAN + FEB accounted for 100.0%");
  expect(text).toContain("JAN accounted for 50.0%");
  expect(text).toContain("THROUGH 2024-02-19");
});
