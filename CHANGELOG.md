# Changelog

## 0.1.0

Initial release of the standalone ccusage-recap CLI.

- Replay a year of local coding agent activity in six animated scenes with a final card for screenshots.
- Explore calendar streaks, monthly token totals, cache reads and days with multiple agents.
- Select a year with `--year`, use `--static` for text or export daily activity and agent names with `--json`.
- Import combined ccusage daily JSON with `--stdin`. Local scans run offline with cost calculations disabled.

Requires Node.js 20+ and a platform supported by ccusage 20.1.6. Animation needs a 76×25 color terminal. Other environments get a text report.
