# Jay’s Power Rankings

A mobile-first sports dashboard with NFL power rankings and an NHL league dashboard and power index.

**Live site:** [leaguesnapshot.com](https://leaguesnapshot.com)

## What it does

- Ranks every NFL team from 32 to 1 after each completed week
- Explains each ranking using record, opponent quality, scoring, and defense
- Shows week-over-week movement and recent results
- Adds next-opponent matchup assessments to each NFL ranking card
- Tracks league scoring, touchdown types, longest scores, and game extremes
- Builds an “If the Playoffs Started Today” bracket for both conferences
- Supports historical seasons and weekly snapshots
- Uses a responsive, logo-free team identity system built from team colors

## Ranking formula

Each team receives a 0–100 score from five weighted signals:

| Signal | Weight | What it measures |
| --- | ---: | --- |
| Win quality | 30% | Opponent performance, with a smaller scoring-margin component |
| Overall record | 25% | Win percentage, with ties counting as half a win |
| Offense | 20% | Points scored per game compared with the league |
| Defense | 20% | Points allowed per game compared with the league |
| Recent form | 5% | Results and margins over the three most recent games |

Win quality is weighted **80% toward opponent strength** and **20% toward scoring margin**. For NFL and NHL wins, opponent strength excludes every meeting between the two teams. Two neutral games at 50% temper small samples. NFL opponent grades combine record (50%), offense (25%) and defense (25%) against a league baseline that also excludes those meetings. NHL opponent grades use points percentage, including overtime and shootout losses.

## Playoff picture

The dashboard follows the NFL’s current 14-team playoff format:

- Four division leaders receive seeds 1–4 in each conference
- Three wild-card teams receive seeds 5–7
- The No. 1 seed receives the conference’s only first-round bye
- Wild Card matchups are 2 vs. 7, 3 vs. 6, and 4 vs. 5
- The Divisional Round reseeds, with No. 1 hosting the lowest remaining seed

Current ties use the applicable data available at the selected week: head-to-head results, division or conference record, common games, strength of victory, and strength of schedule. Point differential and Jay’s Power Index are used only when an early-season tie remains unresolved.

## Data source

GitHub Actions fetches ESPN scoreboards and scoring-play summaries hourly at minute 17 UTC, validates them, and stores JSON under `public/data/nfl/`. The browser reads only same-origin JSON. A failed sync stops deployment, preserving the last successful site.

ESPN does not publish or support this project. Team names, league names, and statistics belong to their respective owners. The interface intentionally avoids team logos.

## Tech stack

- TypeScript
- React and Vinext
- Tailwind CSS
- Lucide icons
- Cloudflare-compatible Sites deployment

## Run locally

Requirements: Node.js 22.13 or newer and pnpm.

```bash
pnpm install
pnpm dev
```

Then open the local URL printed in the terminal.

Create a production build with:

```bash
pnpm build
```

## Project structure

```text
app/
  page.tsx                 Multi-sport home
  nfl/page.tsx             NFL rankings and dashboard
components/
  next-opponent.tsx        Next-opponent matchup assessments
  league-dashboard.tsx     League-wide statistics
  playoff-bracket.tsx      Current playoff field and matchups
  division-standings.tsx   NHL and NFL standings grouped by division
lib/
  rankings.ts              ESPN scores and ranking model
  dashboard-data.ts        Scoring-play aggregation
  playoffs.ts              Seeding and tiebreak logic
```

## Hourly data workflow

Enable GitHub Pages with Source set to GitHub Actions. The workflow runs on main pushes, manual dispatch, and hourly schedules. GitHub may delay scheduled jobs. JSON is included in the deployed Pages artifact and reused through Actions cache; it is not committed. Archived seasons from 2022 are reused; current-season scores and summaries refresh each run.

Run `pnpm data:refresh` before local development, `pnpm test:data` for validation checks, and `pnpm build:github` for a static export. This workflow publishes GitHub Pages. Pregame prediction history is not yet stored.

## Disclaimer

Jay’s Power Rankings is an independent fan project for analysis and entertainment. Forecasts are model estimates, not sportsbook lines or betting advice.

---

Built by [Jay Jones](https://github.com/jayjonesvip).

## NHL

The hourly workflow also fetches official NHL standings and all 32 team schedules. Preseason and playoffs are excluded. Stored JSON lives at `public/data/nhl/current.json` and is published with the site. The NHL page opens on League Dashboard; Power Rankings is the second tab. Rankings automatically activate when all 32 teams have five completed regular-season games. Standings and schedule game counts must agree before publishing; invalid, inconsistent, or truncated responses stop deployment. No manual data confirmation is needed.

Run `pnpm data:refresh:nhl` before a local static build. NHL scores use authoritative standings points (including overtime losses), goal rates, opponent quality, and five-game recent form. The standings table is a league overview and does not implement all official playoff tiebreakers.

## NFL league MVPs

The current dashboard shows separate offensive and defensive statistical MVPs, with a plain-language reason. Actions retains completed-game player box scores and runs `pnpm data:refresh:mvp` after the NFL sync. It publishes `public/data/nfl/mvp-current.json`; browsers read only this same-origin JSON. Picks use 75% position-standardized production per team game and 25% efficiency/disruption. Qualifying players need two appearances and a minimum workload. Blocking, coverage quality, and special teams are outside the model. Run both NFL refresh commands before a local build.

### Opponent-adjusted performance

NFL and NHL dashboards show leaders in offense above expectation and defensive suppression, with team comparisons in the rankings. For each completed game, offense is scoring minus the opponent's average allowed in its other games; defense is the opponent's average scoring in its other games minus scoring allowed. The evaluated game is excluded from both baselines. Opponents need two other completed games. Each qualifying game has equal weight, and both metrics reward positive values. Leaderboards require three qualifying games; samples below five are labeled limited. NHL shootout deciding goals are removed, while overtime goals count. NFL scoring includes offense, defense and special teams. These descriptive comparisons use stored same-origin JSON, are prerendered in page HTML, and do not alter the power-ranking formula.

### MLB regular-season dashboard

The hourly Actions workflow runs `pnpm data:refresh:mlb` to fetch MLB regular-season standings, team hitting/pitching stats and player leaders. It publishes `public/data/mlb/current.json` with all 30 teams and six divisions. Regular-season requests explicitly use `R`; postseason and spring training are excluded even during the playoffs. Before the next regular season starts, the latest completed season remains visible. Team batting-average extremes use hits/at-bats, and pitching extremes use team ERA. Player batting-average leaders use MLB's qualified pool; counting-stat leaders include all players and preserve ties. Team and pitcher wins/losses are shown separately. Snapshots validate all teams, divisions, totals, season and leader scopes before atomically replacing the JSON. The MLB dashboard and home card are prerendered for search engines; browsers read same-origin JSON only. Run the MLB sync before a local static build.


## Weekly power rankings columns

### Editing the opening article

Edit [Jay’s stored prompt](prompts/weekly-column.md) to change the voice and story selection. After a successful Pages deployment that published new editions, [Write weekly ranking columns](.github/workflows/weekly-columns.yml) sends the new leagues together to GitHub Copilot. It uses frozen team stats and the previous published edition from Git history. Ordinary hourly refreshes skip generation. Manual runs generate a preview artifact for all ready leagues and never publish it. Both use the repository owner’s Copilot allowance.

The writer has read-only repository access. A separate job checks the revision, article shape, leader mention and numeric values before updating only the headline and introduction and requesting a Pages refresh. These checks cannot verify every claim in prose. If generation fails or a draft is rejected, the statistical opening stays online. To correct an opening, edit those two fields in the corresponding league JSON under `content/power-rankings/`. Separate paragraphs with `\n\n`.

### Schedule and data

`/nfl/power-rankings/`, `/nhl/power-rankings/`, `/mlb/power-rankings/`, and `/nba/power-rankings/` are static, portrait-branded weekly columns, separate from the hourly league snapshots. NFL/NHL keep their existing statistical ranking models; MLB blends record, run differential, batting average, and ERA. NHL, MLB, and NBA need five games per team; NBA uses the ESPN regular-season standings pipeline described below.

A Tuesday 9 AM `America/New_York` trigger runs alongside the hourly sync. The publisher only replaces an existing edition during Tuesday’s publication window and at most once per weekly slot. This follows [GitHub’s timezone-aware schedule support](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onschedule), including daylight saving time. Actual completion depends on runner availability and sync/build duration; a later Tuesday hourly run can recover a missed trigger. Unready leagues do not displace published editions, and final regular-season editions remain until a qualifying new season.

Published JSON is committed under `content/power-rankings/`, not kept only in an evictable Actions cache. It contains the publication timestamp, source-data timestamp, frozen team order, prose, detailed stats, and (for NFL) next-opponent context. Rebuilding or polling the hourly snapshots cannot change those article contents. Automated commits require the build job’s `contents: write` permission. The browser does not fetch source APIs or update the post on a timer.

### Regular-season player leaders

The static export includes `/sitemap.xml` for the home page, four league dashboards, and published weekly ranking columns, plus a `/robots.txt` sitemap reference. Dashboard modification dates come from stored snapshots; published columns use their frozen publication dates. Unpublished ranking previews use `noindex, follow` and join the sitemap automatically once a real edition is published. All nine public pages have unique titles/descriptions, matching canonical and social URLs, branded social images, and WebPage/breadcrumb structured data; published columns also have BlogPosting schema. `scripts/verify-seo.mjs` runs during export validation on every deployment. `lib/site-url.ts` is the shared canonical URL source. Builds receive `NEXT_PUBLIC_SITE_URL` from GitHub Pages’ configured base URL, so sitemap, robots, canonicals, social images and structured data automatically switch to a connected custom domain on the next deployment.

NFL has a Leaders tab with top-five receiving, rushing, and passing yards; passing, rushing, and receiving touchdowns; and field goals made. These totals come from the same stored completed-game box scores as MVPs, without MVP workload thresholds. NHL’s Scoring tab shows goals, assists, and points leaders above the team grid; traded club stints are combined by player ID. MLB’s Hitting and Pitching tabs show player leaders above their team grids: home runs, hits, qualified batting average, RBI, qualified ERA, wins, strikeouts, saves, and qualified WHIP. MLB leader lists are persisted in `public/data/mlb/current.json`; existing final-season snapshots receive this addition once, then stay frozen. All leader lists use regular-season statistics only and display at most five players, with alphabetical cutoff ordering for tied values.

## NBA regular-season dashboard

`pnpm data:refresh:nba` reads ESPN NBA standings with `season=2027&seasontype=2` for 2026–27. The existing GitHub Actions job refreshes NBA hourly at minute 17 UTC (exceeding the daily minimum), then exports `/nba/` and the NBA home card. Browser refreshes read same-origin `public/data/nba/current.json`, never ESPN directly. GitHub can delay scheduled runs.

The importer validates all 30 unique teams, two 15-team conferences, regular-season scope, records and matching league scoring/win totals before atomically replacing the snapshot. Failed syncs stop deployment and preserve the published site. ESPN ending-year seasons roll forward in October; `NBA_SEASON` can explicitly select 2027 or later. Conference positions follow ESPN; this feed does not provide player leaders.

NBA weekly columns use 60% win percentage and 40% bounded scoring margin per game, without pace or opponent adjustment. They activate after all teams have five games and follow the existing Tuesday publication policy. The dashboard continues refreshing hourly between editions.

### NBA Stats tab and MVP race

The hourly NBA refresh also reads all 30 ESPN regular-season team schedules and completed-game box scores. Completed, normalized game rows are cached under `public/data/nba/<season>/games/`. Player points must sum to the box-score score; game counts, wins, points scored and allowed must agree with standings for every team before publishing. Preseason/postseason games and DNP rows are excluded. Player stints are combined by athlete ID after trades.

The Stats tab shows top-five points, assists, rebounds, steals and blocks **per game**. Qualification requires at least two appearances and 70% of team games. Exact ties share rank; alphabetical order resolves the five-player cutoff. Display rounding does not alter ordering.

The snapshot's MVP model uses points 40%, assists 20%, rebounds 20%, steals 10%, blocks 10%. Category rates are totals per team game, normalized against the best eligible rate; missed appearances therefore reduce production. The 0–100 production grade is multiplied by `0.25 + 0.75 × team power index / 100`. The existing team index measures record (60%) and scoring margin (40%). MVPs need five appearances and 70% participation, and at least two eligible players are needed to select a pick. Traded players combine totals, use the largest club game count or their appearances (whichever is larger) as the opportunity denominator, and weight team strength by stint appearances. Exact score ties are retained. The page shows the pick, next four candidates, component stats, team context and formula. This model describes production and team results; it does not estimate causal wins added or claim to be the official NBA MVP award.

### NBA scoring-type donut

The NBA snapshot shows total league points contributed by free throws, three-pointers and two-point field goals. Each slice measures points, not shots made; the legend includes both points/percentages and made-shot counts. Shooting totals come from completed-game box scores and must reconcile as `FTM + 3 × 3PM + 2 × (FGM − 3PM) = final score` for each team and game. Cached games without shooting totals are fetched once to backfill the new fields. The complete regular-season breakdown (including overtime) refreshes hourly with the snapshot.

### NBA playoff picture

The bottom of the NBA Standings tab shows the postseason field if the season ended at the current snapshot. It follows ESPN's published conference order, including tied-record ordering, rather than Jay's power rankings. In each conference it shows direct positions 1–6; play-in games with 7 hosting 8 and 9 hosting 10; the final play-in matchup hosted by the 7/8 loser; and the fixed first-round bracket (1/8, 4/5, 2/7, 3/6). Playoff seeds 7 and 8 remain placeholders until play-in results exist, without assuming the current seventh/eighth teams qualify. It also lists positions 11–15 outside the play-in. The section uses the same hourly snapshot and does not predict winners or claim teams have clinched. Sources: [NBA play-in format](https://www.nba.com/news/nba-play-in-tournament) and [NBA playoffs](https://www.nba.com/playoffs).
