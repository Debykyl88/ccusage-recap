# Changelog

## 0.1.1

- Show January through December from the first frame of the activity calendar. Future dates appear as faint dots and stay out of statistics and JSON.
- Separate neighboring days with small squares, match the four token volume colors to the legend and mark the longest streak with orange diamonds.
- Use the terminal's foreground color for primary text so headings and dates stay readable on light and dark backgrounds.

## 0.1.0

Initial release of the standalone ccusage-recap CLI.

- Replay a year of local coding agent activity in six animated scenes with a final card for screenshots.
- Explore calendar streaks, monthly token totals, cache reads and days with multiple agents.
- Select a year with `--year`, use `--static` for text or export daily activity and agent names with `--json`.
- Import combined ccusage daily JSON with `--stdin`. Local scans run offline with cost calculations disabled.

Requires Node.js 20+ and a platform supported by ccusage 20.1.6. Animation needs a 76×25 color terminal. Other environments get a text report.
