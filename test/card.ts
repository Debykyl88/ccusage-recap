import { expect } from "vitest";
import { Terminal } from "@xterm/headless";

// Replay the PTY through a terminal so wrapped and scrolled-off rows cannot pass.
async function visibleScreen(output: string) {
  const term = new Terminal({ cols: 76, rows: 25, scrollback: 0, allowProposedApi: true });
  try {
    await new Promise<void>((done) => term.write(output, done));
    const buffer = term.buffer.active;
    return Array.from(
      { length: term.rows },
      (_, i) => buffer.getLine(buffer.viewportY + i)?.translateToString(true) ?? "",
    ).join("\n");
  } finally {
    term.dispose();
  }
}

export async function expectFinalCard(playback: string, plain: string) {
  const card = await visibleScreen(playback);
  expect(card).toContain("YEAR IN REVIEW");
  expect(card).toMatch(/2024 +\/ +THE EXPLORER/);
  expect(card).toContain("LOCAL LOGS THROUGH 2024-12-31");
  expect(card).not.toContain("SPACE pause");
  for (const display of [plain, card]) {
    const lines = display.split("\n").map((line) => line.trim().replace(/ +/g, " "));
    expect(lines).toEqual(
      expect.arrayContaining([
        "Tokens 195",
        "Cache reads 20.0%",
        "Active days 6",
        "Longest streak 3 days / MAR 03 — MAR 05",
        "Peak day DEC 02 / 90",
        "Top agent claude on 4 of 6 active days",
        "Multiple agents 1 day",
      ]),
    );
  }
  expect(card).toMatch(/WEEKLY TOKENS *\n +▃ {7}▄▇ {38}█ *$/m);
}
