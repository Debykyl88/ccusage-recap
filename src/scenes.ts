import type { ActiveReport } from "./report.js";
import { at, canvas, type Frame, type Viewport } from "./frame.js";
import { dayCount, captions, months, fmt, short, pct, label } from "./format.js";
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
            u < 0.19 ? "text" : i === 3 ? "orange" : "mint",
          );
        }
    }),
  );
  mid(12, "Y O U R   Y E A R   I N   A I", "text");
  const p = ease((t - 0.45) / 1.65);
  mid(15, fmt(total * p) + " tokens", "orange");
  mid(17, dayCount(Math.round(days * p), true), "mint");
  type(20, cache, 1.85, "muted");
};
const volumeColors = ["volumeLow", "volumeMid", "volumeHigh", "volumePeak"] as const;
const rhythm: Draw = ({ put, mid, type }, report, t) => {
  const { data, streak } = report.json;
  const { timeline, calendar } = report.insights;
  mid(4, "DAYS WITH RECORDED ACTIVITY", "text");
  const cutoff = Math.floor(data.length * clamp(t / 2.1));
  for (let r = 0; r < 7; r++)
    put(7, 8 + r, at("Mon Tue Wed Thu Fri Sat Sun".split(" "), r), "muted");
  calendar.forEach(({ week, weekday, monthStart, future, intensity, highlight }, i) => {
    const x = 13 + week,
      y = 8 + weekday;
    if (monthStart !== null) put(x, 6, at(months, monthStart), "muted");
    if (future) put(x, y, "·", "future");
    else if (i >= cutoff || intensity === null) put(x, y, "·", i >= cutoff ? "track" : "dim");
    else if (highlight && t > 2.12) put(x, y, "◆", "orange");
    else put(x, y, "▪", at(volumeColors, intensity));
  });
  const partial = calendar.length > data.length;
  const left = partial ? 5 : 11;
  put(left, 16, "·", "dim");
  put(left + 2, 16, "no record", "muted");
  volumeColors.forEach((color, i) => put(left + 16 + i, 16, "▪", color));
  put(left + 21, 16, "token volume", "muted");
  put(left + 38, 16, "◆", "orange");
  put(left + 40, 16, "longest streak", "muted");
  if (partial) {
    put(left + 59, 16, "·", "future");
    put(left + 61, 16, "future", "muted");
  }
  if (t < 2.12) mid(18, dayCount(timeline[cutoff - 1]?.active ?? 0, true), "mint");
  else {
    mid(
      18,
      dayCount(Math.round(streak.days * ease((t - 2.12) / 0.48))).toUpperCase() + " IN A ROW",
      "orange",
    );
    type(20, label(streak.start) + " — " + label(streak.end), 2.38, "text");
  }
};
const evolution: Draw = ({ put, bar, type }, report, t) => {
  const { sums } = report.json;
  const { max, top, recent } = report.insights;
  const { ratio } = captions(report);
  put(7, 4, "TOKENS BY MONTH", "text");
  put(56, 4, "incl. cache", "muted");
  sums.forEach((v, i) => {
    const p = ease((t - i * 0.13) / 0.86),
      y = 6 + i;
    put(7, y, at(months, i), p ? "text" : "dim");
    put(13, y, "·".repeat(43), "track");
    if (p && v) {
      bar(13, y, Math.max(0.13, (43 * p * v) / max), i === top ? "orange" : "mint");
      put(58, y, short(v * p).padStart(8), i === top ? "orange" : "text");
    }
  });
  type(19, ratio, 2.1, "orange");

  if (recent)
    type(
      21,
      months[recent.from] +
        " + " +
        months[recent.to] +
        " accounted for " +
        pct(recent.share) +
        " of tokens",
      2.8,
      "text",
    );
};
const companions: Draw = ({ put, bar, mid, type }, report, t) => {
  const { ranking } = report.json;
  const { timeline } = report.insights;
  const { leader } = captions(report);
  const n = Math.min(timeline.length, Math.floor(timeline.length * clamp(t / 3.12)) + 1);
  const current = at(timeline, n - 1);
  mid(4, "ACTIVE DAYS BY AGENT    /    THROUGH " + label(current.date), "text");
  current.leaders.forEach(([name, num], r) => {
    const y = 7 + 3 * r,
      c = at(
        ["mint", "orange", "violet", "gold"] as const,
        ranking.findIndex((x) => x[0] === name) % 4,
      );
    put(4, y, name.slice(0, 15), c);
    put(20, y, "·".repeat(44), "track");
    bar(20, y, Math.max(0.15, (44 * num) / at(ranking, 0)[1]), c);
    put(66, y, String(num).padStart(3), "text");
  });
  mid(19, dayCount(current.multi) + " with more than one agent", "text");
  if (n === timeline.length) type(21, leader, 3.12, "mint");
};
const personality: Draw = ({ put, mid, type }, report, t) => {
  const { title, personality } = report.json;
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
    if ((x < 28 || x > 46) && y < 16) put(x, y, i % 5 ? "·" : "+", i % 3 ? "track" : "dim");
  }
  rocket.forEach((s, i) => mid(4 + i + rise, s, i === 3 ? "mint" : "text"));
  for (let j = 0; j < 3; j++)
    if (12 + j + rise < 23)
      mid(
        12 + j + rise,
        at(["/██\\", " ▓▓ ", "  ░ "], j).replace("░", Math.floor(t * 10) % 2 ? "░" : " "),
        j ? "orange" : "gold",
      );
  if (t > 0.75) {
    mid(16, title.toUpperCase().split("").join(" "), "orange");
    type(18, personality.evidence, 1.05, "mint");
    type(20, personality.tagline, 2.35, "text");
  }
};
const summary: Draw = ({ put, mid, type }, report, t) => {
  const { year, title } = report.json;
  const { weeks } = report.insights;
  const { facts } = captions(report);
  mid(5, year + "    /    " + title.toUpperCase(), "orange");
  facts.forEach(([key, v], i) => {
    if (t > 0.1 * i) {
      put(5, 8 + i, key, "muted");
      put(71 - v.slice(0, 49).length, 8 + i, v.slice(0, 49), i === 3 ? "orange" : "text");
    }
  });
  if (t > 0.78) {
    mid(16, "WEEKLY TOKENS", "muted");
    weeks.forEach((s, i) => {
      if (s)
        put(
          11 + i,
          17,
          "▁▂▃▄▅▆▇█".charAt(Math.min(7, Math.floor(Math.sqrt(s / Math.max(...weeks)) * 7))),
          s === Math.max(...weeks) ? "orange" : "mint",
        );
    });
  }
  const { highlights, achievements } = report.json;
  if (!highlights.length) type(20, "$ npx ccusage-recap --year " + year, 1.1, "text");
  else if (t > 1) {
    mid(19, "ACHIEVEMENTS UNLOCKED", "muted");
    highlights.forEach((name, i) => {
      const award = achievements.find((a) => a.name === name);
      if (!award || t < 1.15 + i * 0.3) return;
      put(3, 20 + i, name, "mint");
      put(73 - award.evidence.length, 20 + i, award.evidence, "text");
    });
  }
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
      // The final newline scrolls a 25-row terminal by one line.
      const header = id === "summary" ? 1 : 0;
      put(1, header, ">_", "orange");
      put(4, header, "ccusage-recap " + report.json.year, "text");
      put(width - 10 - heading.length, header, heading, "mint");
      put(
        width - 7,
        header,
        String(index + 1).padStart(2, "0") + "/" + String(count).padStart(2, "0"),
        "muted",
      );
      for (let i = 0; i < count; i++) {
        const size = segment - 1;
        put(2 + i * segment, header + 2, "─".repeat(size), "track");
        put(
          2 + i * segment,
          header + 2,
          "━".repeat(i < index ? size : i === index ? Math.ceil(size * fraction) : 0),
          i === index ? "orange" : "mint",
        );
      }
      put(1, height - 2, "─".repeat(width - 2), "track");
      put(1, height - 1, "LOCAL LOGS THROUGH " + report.json.end, "dim");
      if (fraction < 1) put(width - 25, height - 1, "SPACE pause   ← →   Q", "dim");
      draw(screen, report, t);
      if (index < count - 1 && duration - t < 0.18) screen.wipe(1 - (duration - t) / 0.18);
      return screen.frame;
    },
  }),
);
