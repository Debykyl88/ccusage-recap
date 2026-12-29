# ccusage-recap

Unofficial animated year in review for [ccusage](https://github.com/ccusage/ccusage). Requires Node 20+ and a platform supported by ccusage 20.1.6. Install the local tarball with npm, then run the installed command.

```sh
ccusage-recap
ccusage-recap --year 2025
ccusage-recap --static
ccusage-recap --json
ccusage daily --offline --by-agent --json --no-cost | ccusage-recap --stdin
```

Use a true-color terminal at least 76 columns by 25 rows. Space pauses, arrows navigate, Q quits. Redirected output, small terminals, NO_COLOR and NO_MOTION use text. The animation runs for 26 seconds.

The bundled dependency runs with --offline and --no-cost. Installation may access npm. No upload, log storage or telemetry by this wrapper. JSON includes daily totals and agent names. Treat exported data as personal. Missing logs may shorten streaks. Day boundaries use your system timezone. With --stdin, supply combined daily rows grouped in that timezone.

Choose a four-digit year from 1000 to 9999. The current year ends today and other years end on December 31. For `--stdin`, send one JSON document with a `daily` array. Each row needs a calendar date (`period` or `date`, YYYY-MM-DD) and a nonnegative integer `totalTokens`. Include an `agents` breakdown for active dates. Missing cache counts make the cache share unavailable. Empty history succeeds. Invalid input and local scan failures leave stdout empty and return a nonzero status. Use `--json` for machine-readable output even when `--static` is set.

Each day with positive tokens counts once. Agent rankings count active days and can overlap. The animation shows the top four. Cache share is cacheReadTokens divided by totalTokens. The Accelerator requires a later month's volume at least 10 times the first recorded month's. The Unstoppable requires 30 consecutive days. The Multitasker requires multiple agents on more than a third of active days. The Explorer requires three agents. These playful labels describe recorded usage only.

## Development

Use Node.js 26 and the pnpm version pinned in the package manifest. The installed CLI runs on Node.js 20+ without a TypeScript loader. Development and CI use Python 3.9+ on macOS or Linux to run the interactive smoke test in a pseudoterminal.

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm format:check
pnpm build
pnpm test
npm pack
```

Packing rebuilds the ESM output from scratch. The installed CLI tests use npm to install the local archive into a temporary directory, so the tests may need registry access. Set `RECAP_NODE` to an absolute Node executable path to run the installed command with another runtime. GitHub Actions checks Node 20 and 26.

The synthetic 2024 text and JSON fixtures came from the JavaScript prototype at `14d64fe`. The text fixture now uses singular day labels for counts of one. The JSON example retains only active dates to keep the baseline readable. Check the ccusage launcher and combined JSON format before upgrading the pinned runtime dependency.

### Check the installed CLI

Run `pnpm exec vitest run test/installed.test.ts -t 'archive ships|offline local'` after installing development dependencies. The tests inspect the tarball, install it in a temporary directory and run the command with only Node on PATH. A synthetic Claude log straddles both ends of 2024 in Asia/Bangkok. The pinned ccusage export should contain January 1 and December 31 with 17 tokens each. The test pipes that export through `--stdin` and compares the full JSON output with the local scan. It also checks the current year with no flags and verifies that the temporary home acquired no new files.

On Linux, set `RECAP_STRACE` to the absolute path of `strace` to check the local scan and its children for IPv4 and IPv6 connection or send attempts. CI enables this check after installation.
