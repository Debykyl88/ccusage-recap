export function report(rows, year, end = year + "-12-31") {
  const start = Date.parse(year + "-01-01"),
    day = 86400000;
  const data = Array.from(
    { length: 1 + (Date.parse(end) - start) / day },
    (_, i) => ({
      date: new Date(start + i * day).toISOString().slice(0, 10),
      tokens: 0,
      agents: [],
    }),
  );
  let cache = 0,
    total = 0,
    days = 0,
    multi = 0,
    run = 0,
    best = 0,
    finish = 0,
    peak = 0;
  const counts = new Map(),
    sums = Array(12).fill(0);
  if (!Array.isArray(rows)) throw Error("Expected a daily array");
  const seen = new Set();
  for (const row of rows) {
    const {
      period,
      date = period,
      totalTokens: n,
      agents,
      cacheReadTokens: c,
    } = row;
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isSafeInteger(n) || n < 0)
      throw Error("Expected daily rows with ISO dates and token counts");
    if (!date.startsWith(year + "-") || date > end) continue;
    const d = data[(Date.parse(date) - start) / day];
    if (d?.date !== date || seen.has(date))
      throw Error("Invalid or duplicate calendar day");
    seen.add(date);
    if (!n) continue;
    if (!Array.isArray(agents))
      throw Error("Use ccusage daily --by-agent --json");
    d.tokens = n;
    cache += Number.isSafeInteger(c) && c >= 0 ? c : NaN;
    d.agents = [
      ...new Set(agents.filter((a) => a.totalTokens > 0).map((a) => a.agent)),
    ];
    if (
      d.agents.some(
        (a) => typeof a !== "string" || !/^[a-z0-9_-]{1,40}$/i.test(a),
      )
    )
      throw Error("Invalid agent name");
  }
  data.forEach(({ tokens: n, agents, date }, i) => {
    if (!n) {
      run = 0;
      return;
    }
    total += n;
    days++;
    sums[Number(date.slice(5, 7)) - 1] += n;
    if (n > data[peak].tokens) peak = i;
    if (++run > best) {
      best = run;
      finish = i;
    }
    if (agents.length > 1) multi++;
    for (const name of agents) counts.set(name, (counts.get(name) || 0) + 1);
  });
  const ranking = [...counts].sort((a, b) => b[1] - a[1]);
  const max = Math.max(...sums),
    first = sums.findIndex(Boolean),
    top = sums.indexOf(max);
  const title =
    first >= 0 && top > first && max / sums[first] >= 10
      ? "The Accelerator"
      : best >= 30
        ? "The Unstoppable"
        : multi > days / 3
          ? "The Multitasker"
          : ranking.length >= 3
            ? "The Explorer"
            : "Year in Code";
  return {
    year,
    end,
    days,
    total,
    cacheShare: total && Number.isFinite(cache) ? cache / total : null,
    multi,
    ranking,
    sums,
    title,
    peak: days ? data[peak].date : null,
    streak: days
      ? {
          days: best,
          start: data[finish - best + 1].date,
          end: data[finish].date,
        }
      : null,
    data,
  };
}
