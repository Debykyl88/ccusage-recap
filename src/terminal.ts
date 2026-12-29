import { emitKeypressEvents, type Key } from "node:readline";
import { at, viewport, type Frame } from "./frame.js";
import type { Display } from "./playback.js";

const input = process.stdin,
  out = process.stdout;
function fits() {
  return out.columns >= viewport.width && out.rows >= viewport.height;
}
export function canAnimate() {
  return (
    input.isTTY &&
    out.isTTY &&
    fits() &&
    !process.env.CI &&
    process.env.TERM !== "dumb" &&
    !process.env.NO_COLOR &&
    !process.env.NO_MOTION
  );
}
const colors = [
  "afbcd1",
  "f2f6ff",
  "ff995f",
  "6ce8c0",
  "889abb",
  "637491",
  "b39aff",
  "35435b",
  "ffce81",
].map((hex) => {
  const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return "\x1b[38;2;" + rgb.join(";") + "m";
});
function draw(frame: Frame) {
  let color = -1;
  const lines = frame.map((row) =>
    row
      .map(([c, glyph]) => {
        if (color === c) return glyph;
        color = c;
        return at(colors, c) + glyph;
      })
      .join(""),
  );
  out.write("\x1b[" + (frame.length - 1) + "A\r" + lines.join("\r\n"));
}
export const terminal: Display = {
  viewport,
  draw,
  open(control) {
    const quit = () => control("quit");
    const resize = () => {
      if (!fits()) quit();
    };
    const keypress = (_: string, key: Key) => {
      if (key.name === "q" || key.name === "escape" || (key.ctrl && key.name === "c")) quit();
      else if (key.name === "space") control("pause");
      else if (key.name === "right") control("next");
      else if (key.name === "left") control("previous");
    };
    const raw = input.isRaw;
    emitKeypressEvents(input);
    input.setRawMode(true);
    input.on("keypress", keypress);
    out.on("resize", resize);
    process.on("SIGTERM", quit);
    process.on("SIGINT", quit);
    out.write("\x1b[?25l" + "\n".repeat(viewport.height - 1));
    return () => {
      input.off("keypress", keypress);
      out.off("resize", resize);
      process.off("SIGTERM", quit);
      process.off("SIGINT", quit);
      input.setRawMode(raw);
      input.pause();
      out.write("\x1b[0m\x1b[?25h\n");
    };
  },
};
