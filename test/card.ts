import { expect } from "vitest";
import { Terminal } from "@xterm/headless";

// Replay the PTY through a terminal so wrapped and scrolled-off rows cannot pass.
export async function replayScreens(output: string, rows = 25) {
  const term = new Terminal({ cols: 76, rows, scrollback: 0, allowProposedApi: true });
  try {
    const frames: string[] = [];
    const buffer = term.buffer.active;
    const screen = () =>
      Array.from(
        { length: term.rows },
        (_, i) => buffer.getLine(buffer.viewportY + i)?.translateToString(true) ?? "",
      ).join("\n");
    // Sample the visible scene as the cursor reaches the footer.
    term.onLineFeed(() => {
      if (buffer.cursorY === term.rows - 1) frames.push(screen());
    });
    await new Promise<void>((done) => term.write(output, done));
    return { frames, card: screen() };
  } finally {
    term.dispose();
  }
}

export function expectFinalCard(card: string, plain: string) {
  expect(card).toContain("YEAR IN REVIEW");
  expect(card).toMatch(/2024 +\/ +THE AGENT WHISPERER/);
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
  expect(card).toMatch(/WEEKLY TOKENS *\n {11}▃ {7}▄▇ {38}█ *$/m);
  expect(card).not.toContain("TOKENS BY MONTH");
}
