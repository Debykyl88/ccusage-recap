import type { ActiveReport } from "./report.js";
import { at, canvas, type Frame, type Viewport } from "./frame.js";
import { captions, months, fmt, short, pct, label } from "./format.js";
const digits = [
  "75557",
  "13117",
  "71747",
  "71717",
  "55711",
  "74717",
  "74757",
  "71111",
  "75757",
  "75717",
];
const clamp = (x: number) => Math.max(0, Math.min(1, x)),
  ease = (x: number) => 1 - (1 - clamp(x)) ** 3;

type Draw = (screen: ReturnType<typeof canvas>, report: ActiveReport, t: number) => void;
interface Scene {
  readonly id: string;
  readonly duration: number;
  render(report: ActiveReport, progress: number, viewport: Viewport): Frame;
}
const intro: Draw = ({ put, mid, type }, report, t) => {
  const { year, days, total } = report.json;
  const { cache } = captions(report);
  Array.from(String(year)).forEach((v, i) =>
    Array.from(at(digits, Number(v))).forEach((bits, y) => {
      for (let x = 0; x < 3; x++)
        if (Number(bits) & (4 >> x)) {
          const u = t - i * 0.09 - y * 0.04 - x * 0.018;
          put(
            15 + 12 * i + 3 * x,
            5 + y,
            u < 0 ? "···" : u < 0.11 ? "░░░" : u < 0.19 ? "▓▓▓" : "███",
            u < 0.19 ? 1 : i === 3 ? 2 : 3,
          );
        }
    }),
  );
  mid(12, "Y O U R   Y E A R   I N   A I", 1);
  const p = ease((t - 0.45) / 1.65);
  mid(15, fmt(total * p) + " tokens", 2);
  mid(17, fmt(days * p) + " active days", 3);
  type(20, cache, 1.85, 4);
};
const rhythm: Draw = ({ put, mid, type }, report, t) => {
  const { data, streak } = report.json;
  const { timeline, offset } = report.insights;
  mid(4, "DAYS WITH RECORDED ACTIVITY", 1);
  const cutoff = Math.floor(data.length * clamp(t / 2.1));
  for (let r = 0; r < 7; r++) put(7, 7 + r, at("Mon Tue Wed Thu Fri Sat Sun".split(" "), r), 4);
  timeline.forEach(({ intensity: q, highlight: inStreak, date }, i) => {
    const x = 13 + Math.floor((i + offset) / 7),
      y = 7 + ((i + offset) % 7);
    const v = at(data, i).tokens;
    if (date.endsWith("-01")) put(x, 6, label(date).slice(0, 3), 4);
    const highlight = inStreak && t > 2.12;
    put(
      x,
      y,
      i >= cutoff || !v ? "·" : highlight ? "█" : "░▒▓█".charAt(q),
      i >= cutoff ? 7 : !v ? 5 : highlight ? 2 : i > cutoff - 8 ? 1 : 3,
    );
  });
  mid(15, "· no record     ░▒▓█ token volume     █ longest streak", 4);
  put(49, 15, "█", 2);
  if (t < 2.12) mid(18, (timeline[cutoff - 1]?.active ?? 0) + " active days", 3);
  else {
    mid(18, Math.round(streak.days * ease((t - 2.12) / 0.48)) + " DAYS IN A ROW", 2);
    type(20, label(streak.start) + " — " + label(streak.end), 2.38, 1);
  }
};
const evolution: Draw = ({ put, bar, type }, report, t) => {
  const { sums, end } = report.json;
  const { max, top, recentShare } = report.insights;
  const { ratio } = captions(report);
  put(7, 4, "TOKENS BY MONTH", 1);
  put(56, 4, "incl. cache", 4);
  sums.forEach((v, i) => {
    const p = ease((t - i * 0.13) / 0.86),
      y = 6 + i;
    put(7, y, at(months, i), p ? 1 : 5);
    put(13, y, "·".repeat(43), 7);
    if (p && v) {
      bar(13, y, Math.max(0.13, (43 * p * v) / max), i === top ? 2 : 3);
      put(58, y, short(v * p).padStart(8), i === top ? 2 : 1);
    }
  });
  type(19, ratio, 2.1, 2);
  const last = +end.slice(5, 7);
  if (recentShare !== null)
    type(
      21,
      months[last - 2] +
        " + " +
        months[last - 1] +
        " accounted for " +
        pct(recentShare) +
        " of tokens",
      2.8,
      1,
    );
};
const companions: Draw = ({ put, bar, mid, type }, report, t) => {
  const { ranking } = report.json;
  const { timeline } = report.insights;
  const { leader } = captions(report);
  const n = Math.min(timeline.length, Math.floor(timeline.length * clamp(t / 3.12)) + 1);
  const current = at(timeline, n - 1);
  mid(4, "ACTIVE DAYS BY AGENT    /    THROUGH " + label(current.date), 1);
  current.leaders.forEach(([name, num], r) => {
    const y = 7 + 3 * r,
      c = at([3, 2, 6, 8], ranking.findIndex((x) => x[0] === name) % 4);
    put(4, y, name.slice(0, 15), c);
    put(20, y, "·".repeat(44), 7);
    bar(20, y, Math.max(0.15, (44 * num) / at(ranking, 0)[1]), c);
    put(66, y, String(num).padStart(3), 1);
  });
  mid(19, current.multi + " days with more than one agent", 1);
  if (n === timeline.length) type(21, leader, 3.12, 3);
};
const personality: Draw = ({ put, mid, type }, report, t) => {
  const { title, streak } = report.json;
  const { accelerator, unstoppable } = report.insights;
  const { ratio, leader } = captions(report);
  const rocket = [
    "       /\\       ",
    "      /  \\      ",
    "     / /\\ \\     ",
    "    |  ()  |    ",
    "    |      |    ",
    "   /|      |\\   ",
    "  /_|______|_\\  ",
    "     /|  |\\     ",
  ];
  const rise = Math.round(9 * (1 - ease(t / 0.8)));
  for (let i = 0; i < 36; i++) {
    const x = (i * 31 + 1) % 73,
      y = 4 + ((i * 13 + Math.floor(t * (3 + (i % 4)))) % 18);
    if ((x < 28 || x > 46) && y < 16) put(x, y, i % 5 ? "·" : "+", i % 3 ? 7 : 5);
  }
  rocket.forEach((s, i) => mid(4 + i + rise, s, i === 3 ? 3 : 1));
  for (let j = 0; j < 3; j++)
    if (12 + j + rise < 23)
      mid(
        12 + j + rise,
        at(["/██\\", " ▓▓ ", "  ░ "], j).replace("░", Math.floor(t * 10) % 2 ? "░" : " "),
        j ? 2 : 8,
      );
  if (t > 0.75) {
    mid(16, title.toUpperCase().split("").join(" "), 2);
    type(18, accelerator ? ratio : leader, 1.05, 1);
    type(
      20,
      (unstoppable ? "THE UNSTOPPABLE   /   " : "Longest streak   /   ") + streak.days + " days",
      1.88,
      3,
    );
  }
};
const summary: Draw = ({ put, mid, type }, report, t) => {
  const { year, title } = report.json;
  const { weeks } = report.insights;
  const { facts } = captions(report);
  mid(5, year + "    /    " + title.toUpperCase(), 2);
  facts.forEach(([key, v], i) => {
    if (t > 0.1 * i) {
      put(5, 8 + i, key, 4);
      put(71 - v.slice(0, 49).length, 8 + i, v.slice(0, 49), i === 3 ? 2 : 1);
    }
  });
  if (t > 0.78)
    weeks.forEach((s, i) => {
      if (s)
        put(
          11 + i,
          17,
          "▁▂▃▄▅▆▇█".charAt(Math.min(7, Math.floor(Math.sqrt(s / Math.max(...weeks)) * 7))),
          s === Math.max(...weeks) ? 2 : 3,
        );
    });
  type(20, "$ npx ccusage-recap --year " + year, 1.1, 1);
};

const definitions: readonly { id: string; heading: string; duration: number; draw: Draw }[] = [
  { id: "intro", heading: "YOUR YEAR IN AI", duration: 3.4, draw: intro },
  { id: "rhythm", heading: "YOUR RHYTHM", duration: 4.4, draw: rhythm },
  { id: "evolution", heading: "YOUR EVOLUTION", duration: 4.7, draw: evolution },
  { id: "companions", heading: "YOUR COMPANIONS", duration: 4.8, draw: companions },
  { id: "personality", heading: "YOUR PERSONALITY", duration: 3.8, draw: personality },
  { id: "summary", heading: "YEAR IN REVIEW", duration: 4.9, draw: summary },
];
export const scenes: readonly Scene[] = definitions.map(
  ({ id, heading, duration, draw }, index) => ({
    id,
    duration,
    render(report, progress, viewport) {
      const fraction = clamp(progress);
      const t = duration * fraction;
      const screen = canvas(viewport, t);
      const { put } = screen;
      const { width, height } = viewport;
      const count = definitions.length;
      const segment = Math.floor((width - 4) / count);
      put(1, 0, ">_", 2);
      put(4, 0, "ccusage-recap " + report.json.year, 1);
      put(width - 10 - heading.length, 0, heading, 3);
      put(
        width - 7,
        0,
        String(index + 1).padStart(2, "0") + "/" + String(count).padStart(2, "0"),
        4,
      );
      for (let i = 0; i < count; i++) {
        const size = segment - 1;
        put(2 + i * segment, 2, "─".repeat(size), 7);
        put(
          2 + i * segment,
          2,
          "━".repeat(i < index ? size : i === index ? Math.ceil(size * fraction) : 0),
          i === index ? 2 : 3,
        );
      }
      put(1, height - 2, "─".repeat(width - 2), 7);
      put(1, height - 1, "LOCAL LOGS THROUGH " + report.json.end, 5);
      put(width - 25, height - 1, "SPACE pause   ← →   Q", 5);
      draw(screen, report, t);
      if (index < count - 1 && duration - t < 0.18) screen.wipe(1 - (duration - t) / 0.18);
      return screen.frame;
    },
  }),
);
