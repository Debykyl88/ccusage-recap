# ccusage-recap

Watch your year with AI coding agents in six terminal scenes. See when you were most active, which agents you used together and how your token usage changed. The final card stays on screen for a screenshot.

An independent, unofficial CLI powered by [ccusage](https://github.com/ccusage/ccusage). Requires Node.js 20+ and a platform supported by ccusage 20.1.6. Keep npm optional dependencies enabled for the native ccusage executable.

## Quick start

Run the current year through today with local logs. The first run may download the package and its dependencies from npm.

```sh
npx ccusage-recap
```

Choose a year, get plain text or export JSON.

```sh
npx ccusage-recap --year 2025
npx ccusage-recap --static
npx ccusage-recap --json
```

For a persistent installation, run `npm install --global ccusage-recap` and use `ccusage-recap` directly. A separate ccusage installation is only needed if you want to generate your own export with the upstream CLI.

```sh
ccusage daily --offline --by-agent --json --no-cost | ccusage-recap --stdin
```

### Sample text report

This example uses synthetic data for two days.

```text
2024 / The Accelerator / through 2024-12-31
Tokens  105
Cache reads  20.0%
Active days  2
Longest streak  2 days   /   FEB 29 — MAR 01
Peak day  MAR 01   /   100
Top agent  codex on 2 of 2 active days
Multiple agents  1 day
MAR reached 20.0× the volume of FEB
codex  2 days
claude  1 day
That escalated quickly.

Achievements
The Multitasker  Multiple agents on 1 of 2 active days
The 10x Developer  MAR reached 20.0× the volume of FEB
The Friday Deployer  Fridays led with 100 tokens
```

## Playback and privacy

Use a true-color terminal at least 76 columns by 25 rows. Space pauses, arrows navigate, Q quits. Redirected output, small terminals, NO_COLOR and NO_MOTION use text. The animation runs for 26 seconds.

The installed CLI runs ccusage with `--offline` and `--no-cost`. Installation may access npm. No upload, log storage or telemetry by this wrapper. JSON includes daily totals and agent names. Treat exported data as personal. Missing logs may shorten streaks. Day boundaries use your system timezone. With --stdin, supply combined daily rows grouped in that timezone.

## Input and metrics

The calendar shows January through December. Colored squares indicate token volume and orange diamonds mark your longest streak. Dots indicate days without records. Faint dots mark future dates in terminals that support dim text.

Choose a four-digit year from 1000 to 9999. For the current year, statistics and JSON include dates only through today. Other years end on December 31. For `--stdin`, send one JSON document with a `daily` array. Each row needs a calendar date (`period` or `date`, YYYY-MM-DD) and a nonnegative integer `totalTokens`. Include an `agents` breakdown for active dates. Missing cache counts make the cache share unavailable. Empty history succeeds. Invalid input and local scan failures leave stdout empty and return a nonzero status. Use `--json` for machine-readable output even when `--static` is set.

Each day with positive tokens counts once. Agent rankings count active days and can overlap. The animation shows the top four. Cache share is cacheReadTokens divided by totalTokens.

## Personality and achievements

The first matching title below wins. The rocket scene reveals the title, one supporting fact and a tagline. Other matches become achievements. The final card highlights up to three, skipping repeated categories including the winner’s. For instance, a Tokenmaxxer can show a billion-token day, a streak and monthly growth together.

Use `--static` for the full list. JSON keeps `title` and adds `personality` and `achievements` with a name, evidence and tagline for each award. `highlights` lists names in card order. With no activity the personality is null and both lists are empty.

These are playful descriptions of recorded usage. Token counts include cache reads. A day with multiple agents says nothing about whether they ran simultaneously. The data cannot establish productivity, actual deployments or time spent coding.

<details>
<summary>Personality rules in priority order</summary>

| Title                   | Recorded activity                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------- |
| The Final Boss          | At least 365 active days                                                                      |
| The Tokenmaxxer         | Over 10 billion tokens                                                                        |
| The Token Billionaire   | Over 1 billion tokens on one day                                                              |
| Touch Grass             | 100 consecutive active days                                                                   |
| Locked In               | 60 consecutive active days                                                                    |
| The Hockey Stick        | A later peak month reaches 100× the first active month                                        |
| We Are So Back          | 7 consecutive active days after a gap of 30+ days between records                             |
| The Orchestrator        | At least 3 agents on each of 5 or more days                                                   |
| The Model Tourist       | 5+ agents, each present on fewer than half the active days                                    |
| The Agent Whisperer     | At least 5 agents                                                                             |
| The AI Maximalist       | 200+ active days and 3+ agents                                                                |
| The Cache Me Outside    | At least 99% cache reads                                                                      |
| The Cache Lord          | Over 95% cache reads and at least 100 million tokens                                          |
| The Context Hoarder     | Over 1 billion cache-read tokens                                                              |
| The Side Quest Enjoyer  | 10+ distinct weekends and at least 80% of active days on weekends                             |
| The Weekend Warrior     | 20+ active days, more than half on weekends                                                   |
| The Comeback Kid        | Latest completed quarter reaches 10× the preceding nonzero quarter, both in the selected year |
| The Unhinged            | Peak day reaches 100× the median active day                                                   |
| The Pivot Master        | At least 3 changes of leader between consecutive months                                       |
| The Plot Twist          | Different leaders in the first and second halves of the year                                  |
| The Blitzscaler         | At least 3 consecutive month-to-month doublings from a positive base                          |
| The Stealth Founder     | No records in January–June and 100+ active days in July–December                              |
| The Endgame             | As of December, over 75% of tokens in November and December with earlier activity             |
| The Solo Founder        | One agent and 100+ active days                                                                |
| The Compounder          | 6 consecutive active months of strictly increasing volume                                     |
| The Consistency Enjoyer | At least 15 active days in every month                                                        |
| The Daily Driver        | 250+ active days                                                                              |
| The Power User          | 200+ active days and at least 1 billion tokens                                                |
| The Main Character      | 100+ active days, one agent on at least 95%                                                   |
| The Monogamist          | One agent and 50+ active days                                                                 |
| The Polyglot            | 3+ agents with 30+ active days each                                                           |
| The Accelerator         | A later peak month reaches 10× the first active month                                         |
| The Unstoppable         | 30 consecutive active days                                                                    |
| The Multitasker         | Multiple agents on more than a third of active days                                           |
| The Explorer            | At least 3 agents                                                                             |
| Year in Code            | Fallback for all other active histories                                                       |

Leader changes require a unique leader by active days in each period. Cache awards require cache counts on all active days. Weekends are Saturday and Sunday.

Three additional achievements only appear as badges. **The 10x Developer** uses the Accelerator threshold. **The Burst Mode** requires 10+ active days and at least half the tokens on the five busiest days. **The Friday Deployer** requires Friday to lead all weekdays strictly by total tokens.

</details>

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

The synthetic 2024 text and JSON fixtures came from the JavaScript prototype at `14d64fe`. The fixtures also reflect singular day labels and the personality and achievement fields. The JSON example retains only active dates to keep the baseline readable. Check the ccusage launcher and combined JSON format before upgrading the pinned runtime dependency.

### Check the installed CLI

Run `pnpm exec vitest run test/installed.test.ts -t 'archive ships|offline local'` after installing development dependencies. The tests inspect the tarball, install it in a temporary directory and run the command with only Node on PATH. A synthetic Claude log straddles both ends of 2024 in Asia/Bangkok. The pinned ccusage export should contain January 1 and December 31 with 17 tokens each. The test pipes that export through `--stdin` and compares the full JSON output with the local scan. It also checks the current year with no flags and verifies that the temporary home acquired no new files.

On Linux, set `RECAP_STRACE` to the absolute path of `strace` to check the local scan and its children for IPv4 and IPv6 connection or send attempts. CI enables this check after installation.

### Verify the six-scene recap from a tarball

From the checkout, run the following on macOS or Linux after `pnpm install --frozen-lockfile`.

```sh
pnpm exec vitest run test/installed.test.ts -t 'five local sources'
```

The test packs and installs the CLI in a temporary directory. It sets up an isolated home with synthetic Claude, Codex, Amp, Gemini and Pi logs in UTC. It runs the installed `ccusage-recap --year 2024` unattended in a 76×25 pseudoterminal and compares the result with `--static` and `--json`. No personal logs are needed.

Expect about 26 seconds of playback, plus setup time. Your Year in AI counts up to 195 tokens. Your Rhythm highlights March 3–5. Your Evolution shows March and December tied at 90 tokens each. Your Companions ends with Claude in front. Your Personality explains The Agent Whisperer with five distinct agents across six days.

After exit, Year in Review should still fit on screen with the following figures.

| 2024 · The Agent Whisperer | Expected result                                                      |
| -------------------------- | -------------------------------------------------------------------- |
| Tokens and cache reads     | 195 and 20.0%                                                        |
| Active days                | 6                                                                    |
| Longest streak             | March 3–5, 3 days                                                    |
| Peak day                   | December 2, 90 tokens                                                |
| Top agent                  | claude on 4 of 6 active days                                         |
| Multiple agents            | 1 day                                                                |
| Weekly tokens              | Weeks 1, 9, 10 and 49 show ▃, ▄, ▇ and █. All other weeks are blank. |

The test checks for synthetic prompts, paths, project names and costs in the animation, text and JSON. JSON contains personal daily activity and agent names. Review the file before sharing it.

## License

[MIT](https://github.com/drugoi/ccusage-recap/blob/main/LICENSE)
