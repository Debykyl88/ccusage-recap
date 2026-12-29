import type { ActiveReport } from "./report.js";
const height = 25;
function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) throw new RangeError("Missing display value at index " + index);
  return item;
}
const months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const short = (n: number) =>
  n >= 1e9 ? (n / 1e9).toFixed(2) + "B" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : fmt(n);
const pct = (n: number) => (100 * n).toFixed(1) + "%";
const label = (d: string) => months[+d.slice(5, 7) - 1] + " " + d.slice(8);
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
const starts = [0, 3.4, 7.8, 12.5, 17.3, 21.1, 26];
const clamp = (x: number) => Math.max(0, Math.min(1, x)),
  ease = (x: number) => 1 - (1 - clamp(x)) ** 3;
export function presentation(stats: ActiveReport) {
  const { year, data, days, total, ranking, multi, streak, peak, sums, title, cacheShare, end } =
    stats;
  const top = sums.indexOf(Math.max(...sums)),
    first = sums.findIndex(Boolean);
  const ratio =
    top > first
      ? months[top] +
        " reached " +
        (at(sums, top) / at(sums, first)).toFixed(1) +
        "× the volume of " +
        months[first]
      : months[top] + " accounted for " + pct(at(sums, top) / total) + " of tokens";
  const cache =
    cacheShare === null
      ? "Cache reads unavailable"
      : pct(cacheShare) + " of tokens were cache reads";
  const best = streak.days + " days   /   " + label(streak.start) + " — " + label(streak.end);
  const lead = ranking[0],
    leader = lead
      ? lead[0] + " on " + lead[1] + " of " + days + " active days"
      : "Agent details unavailable";
  const peakDay = data.find((d) => d.date === peak);
  if (!peakDay) throw Error("Peak day outside reporting period");
  const facts: [string, string][] = [
    ["Tokens", fmt(total)],
    ["Cache reads", cacheShare === null ? "unknown" : pct(cacheShare)],
    ["Active days", String(days)],
    ["Longest streak", best],
    ["Peak day", label(peak) + "   /   " + short(peakDay.tokens)],
    ["Top agent", leader],
    ["Multiple agents", multi + " days"],
  ];
  const offset = (new Date(year + "-01-01").getUTCDay() + 6) % 7;
  const levels = data
    .map((d) => d.tokens)
    .filter(Boolean)
    .sort((a, b) => a - b);
  const weeks = Array<number>(54).fill(0);
  data.forEach((d, i) => {
    const index = Math.floor((i + offset) / 7);
    weeks[index] = at(weeks, index) + d.tokens;
  });
  const plain = [
    year + " / " + title + " / through " + end,
    ...facts.map(([k, v]) => k + "  " + v),
    ratio,
    ...ranking.map(([name, n]) => name + "  " + n + " days"),
  ].join("\n");
  function frame(time: number) {
    const k = starts.slice(1, -1).filter((x) => time >= x).length,
      t = time - at(starts, k),
      len = at(starts, k + 1) - at(starts, k);
    const a = Array.from({ length: height }, () => Array<string>(76).fill("0 "));
    function put(x: number, y: number, s: string, c = 1) {
      for (const ch of s) {
        if (a[y] && x >= 0 && x < 76) a[y][x] = c + ch;
        x++;
      }
    }
    const mid = (y: number, s: string, c: number) => put(Math.floor((76 - s.length) / 2), y, s, c);
    const type = (y: number, s: string, start: number, c = 1) => {
      if (t >= start) {
        const i = Math.floor((t - start) * 48);
        put(Math.floor((76 - s.length) / 2), y, s.slice(0, i) + (i < s.length ? "_" : ""), c);
      }
    };
    const bar = (x: number, y: number, n: number, c: number) => {
      put(x, y, "█".repeat(Math.floor(n)), c);
      if (n % 1 >= 0.125) put(x + Math.floor(n), y, " ▏▎▍▌▋▊▉".charAt(Math.floor((n % 1) * 8)), c);
    };
    put(1, 0, ">_", 2);
    put(4, 0, "ccusage-recap " + year, 1);
    const heading = at(
      [
        "YOUR YEAR IN AI",
        "YOUR RHYTHM",
        "YOUR EVOLUTION",
        "YOUR COMPANIONS",
        "YOUR PERSONALITY",
        "YEAR IN REVIEW",
      ],
      k,
    );
    put(66 - heading.length, 0, heading, 3);
    put(69, 0, "0" + (k + 1) + "/06", 4);
    for (let i = 0; i < 6; i++) {
      put(2 + i * 12, 2, "─".repeat(11), 7);
      put(
        2 + i * 12,
        2,
        "━".repeat(i < k ? 11 : i === k ? Math.ceil((11 * t) / len) : 0),
        i === k ? 2 : 3,
      );
    }
    put(1, 23, "─".repeat(74), 7);
    put(1, 24, "LOCAL LOGS THROUGH " + end, 5);
    put(51, 24, "SPACE pause   ← →   Q", 5);
    if (k === 0) {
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
    }
    if (k === 1) {
      mid(4, "DAYS WITH RECORDED ACTIVITY", 1);
      const cutoff = Math.floor(data.length * clamp(t / 2.1));
      for (let r = 0; r < 7; r++) put(7, 7 + r, at("Mon Tue Wed Thu Fri Sat Sun".split(" "), r), 4);
      data.forEach(({ tokens: v, date }, i) => {
        const x = 13 + Math.floor((i + offset) / 7),
          y = 7 + ((i + offset) % 7),
          q = [0.25, 0.5, 0.75].filter((n) => v > at(levels, Math.floor(n * levels.length))).length;
        if (date.endsWith("-01")) put(x, 6, label(date).slice(0, 3), 4);
        const highlight = date >= streak.start && date <= streak.end && t > 2.12;
        put(
          x,
          y,
          i >= cutoff || !v ? "·" : highlight ? "█" : "░▒▓█".charAt(q),
          i >= cutoff ? 7 : !v ? 5 : highlight ? 2 : i > cutoff - 8 ? 1 : 3,
        );
      });
      mid(15, "· no record     ░▒▓█ token volume     █ longest streak", 4);
      put(49, 15, "█", 2);
      if (t < 2.12)
        mid(18, data.slice(0, cutoff).filter((x) => x.tokens).length + " active days", 3);
      else {
        mid(18, Math.round(streak.days * ease((t - 2.12) / 0.48)) + " DAYS IN A ROW", 2);
        type(20, label(streak.start) + " — " + label(streak.end), 2.38, 1);
      }
    }
    if (k === 2) {
      put(7, 4, "TOKENS BY MONTH", 1);
      put(56, 4, "incl. cache", 4);
      sums.forEach((v, i) => {
        const p = ease((t - i * 0.13) / 0.86),
          y = 6 + i;
        put(7, y, at(months, i), p ? 1 : 5);
        put(13, y, "·".repeat(43), 7);
        if (p && v) {
          bar(13, y, Math.max(0.13, (43 * p * v) / at(sums, top)), i === top ? 2 : 3);
          put(58, y, short(v * p).padStart(8), i === top ? 2 : 1);
        }
      });
      type(19, ratio, 2.1, 2);
      const last = +end.slice(5, 7);
      if (last > 2)
        type(
          21,
          months[last - 2] +
            " + " +
            months[last - 1] +
            " accounted for " +
            pct((at(sums, last - 2) + at(sums, last - 1)) / total) +
            " of tokens",
          2.8,
          1,
        );
    }
    if (k === 3) {
      const n = Math.min(data.length, Math.floor(data.length * clamp(t / 3.12)) + 1);
      mid(4, "ACTIVE DAYS BY AGENT    /    THROUGH " + label(at(data, n - 1).date), 1);
      const counts = new Map<string, number>();
      for (const d of data.slice(0, n))
        for (const name of d.agents) counts.set(name, (counts.get(name) || 0) + 1);
      [...counts]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .forEach(([name, num], r) => {
          const y = 7 + 3 * r,
            c = at([3, 2, 6, 8], ranking.findIndex((x) => x[0] === name) % 4);
          put(4, y, name.slice(0, 15), c);
          put(20, y, "·".repeat(44), 7);
          bar(20, y, Math.max(0.15, (44 * num) / at(ranking, 0)[1]), c);
          put(66, y, String(num).padStart(3), 1);
        });
      mid(
        19,
        data.slice(0, n).filter((x) => x.agents.length > 1).length +
          " days with more than one agent",
        1,
      );
      if (n === data.length) type(21, leader, 3.12, 3);
    }
    if (k === 4) {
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
        type(18, title === "The Accelerator" ? ratio : leader, 1.05, 1);
        type(
          20,
          (streak.days >= 30 ? "THE UNSTOPPABLE   /   " : "Longest streak   /   ") +
            streak.days +
            " days",
          1.88,
          3,
        );
      }
    }
    if (k === 5) {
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
    }
    if (k < 5 && len - t < 0.18)
      for (let y = 3; y < 23; y++) if ((y - 3) / 20 < 1 - (len - t) / 0.18) at(a, y).fill("0 ");
    return a;
  }
  return { frame, plain };
}
export function show(stats: ActiveReport, forceStatic = false) {
  const { frame, plain } = presentation(stats);
  const rgb = [
    "afbcd1",
    "f2f6ff",
    "ff995f",
    "6ce8c0",
    "889abb",
    "637491",
    "b39aff",
    "35435b",
    "ffce81",
  ];
  const out = process.stdout,
    input = process.stdin;
  if (
    forceStatic ||
    !out.isTTY ||
    !input.isTTY ||
    out.columns < 76 ||
    out.rows < height ||
    process.env.CI ||
    process.env.TERM === "dumb" ||
    process.env.NO_COLOR ||
    process.env.NO_MOTION
  ) {
    console.log(plain);
    return;
  }
  let time = 0,
    paused = false,
    prev = Date.now();
  function stop() {
    out.write("\x1b[0m\x1b[?25h\n");
    input.setRawMode(false);
    process.exit();
  }
  input.setRawMode(true);
  input.on("data", (buf) => {
    const key = buf.toString();
    if (["q", "Q", "\x03", "\x1b"].includes(key)) stop();
    if (key === " ") paused = !paused;
    if (key === "\x1b[C") time = starts.find((x) => x > time + 0.05) ?? 0;
    if (key === "\x1b[D") time = starts.filter((x) => x < time - 0.2).pop() ?? 0;
  });
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
  out.write("\x1b[?25l" + "\n".repeat(height - 1));
  function tick() {
    if (out.columns < 76 || out.rows < height) stop();
    const now = Date.now();
    if (!paused) time += (now - prev) / 1000;
    prev = now;
    let col = -1;
    out.write(
      "\x1b[24A\r" +
        frame(Math.min(time, 25.99))
          .map((row) =>
            row
              .map((cell) => {
                const c = Number(cell.charAt(0)),
                  v = cell.slice(1);
                if (col === c) return v;
                col = c;
                return (
                  "\x1b[38;2;" +
                  Array.from(at(rgb, c).matchAll(/../g), (m) => m[0])
                    .map((x) => parseInt(x, 16))
                    .join(";") +
                  "m" +
                  v
                );
              })
              .join(""),
          )
          .join("\r\n"),
    );
    if (time >= 26) stop();
    setTimeout(tick, 66);
  }
  tick();
}
