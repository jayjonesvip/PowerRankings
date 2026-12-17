import { siteUrl } from "../lib/site-url.ts";
import { hockeyGoalBreakdown } from "../lib/nhl-goals.ts";
import { validateBaseballSnapshot } from "../lib/mlb-model.ts";
import { readFile, readdir, access } from "node:fs/promises";
await access("out/nfl/index.html");
await access("out/nhl/index.html");
const hockey = JSON.parse(await readFile("out/data/nhl/current.json", "utf8"));
if (hockey.schemaVersion !== 1 || hockey.teams.length !== 32 || !Number.isFinite(Date.parse(hockey.updatedAt)) ||
    hockey.rankingsReady !== hockey.teams.every(t => t.gamesPlayed >= 5) ||
    hockey.rankings.length !== (hockey.rankingsReady ? 32 : 0)) throw new Error("Invalid NHL export");
await access("out/index.html");
const mvp = JSON.parse(await readFile("out/data/nfl/mvp-current.json", "utf8"));
if (mvp.schemaVersion !== 1 || !Number.isFinite(Date.parse(mvp.updatedAt)) || !Number.isInteger(mvp.completedGames) || [mvp.offense, mvp.defense].some(p => p && (!p.reason || !Number.isFinite(p.index)))) throw new Error("Invalid MVP export");
const seasons = await readdir("out/data/nfl");
const published = JSON.parse(await readFile("out/data/nfl/current.json", "utf8"));
if (!seasons.includes(String(published.season)) || published.completedGames < 1 || mvp.season !== published.season) throw new Error("Invalid published regular-season selection");
for (const season of seasons.filter(name => /^\d{4}$/.test(name))) {
  const manifest = JSON.parse(await readFile(`out/data/nfl/${season}/manifest.json`, "utf8"));
  if (manifest.schemaVersion !== 1 || !Number.isFinite(Date.parse(manifest.updatedAt))) throw new Error("Invalid manifest");
  for (let week = 1; week <= 18; week++) {
    const payload = JSON.parse(await readFile(`out/data/nfl/${season}/week-${week}.json`, "utf8"));
    for (const event of payload.events.filter(e => e.status.type.completed)) {
      await access(`out/data/nfl/${season}/summaries/${event.id}.json`);
    }
  }
}
for (const name of await readdir("out/_next/static/chunks")) {
  if (name.endsWith(".js") && /site\.api\.espn\.com|api-web\.nhle\.com|statsapi\.mlb\.com/.test(await readFile(`out/_next/static/chunks/${name}`, "utf8"))) {
    throw new Error("Provider URL found in browser bundle");
  }
}
console.log("Static pages, all JSON dependencies, and browser bundles verified");

// Check rendered HTML, excluding scripts/RSC props: data must be real page markup.
const htmlText = async (path) => (await readFile(path, "utf8"))
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
const nflHtml = await htmlText("out/nfl/index.html");
if (!nflHtml.includes('id="division-standings"') || !nflHtml.includes('id="league-stats"') || nflHtml.includes('id="rankings-tab"') || !nflHtml.replace(/<[^>]*>/g, "").includes("AFC East")) throw new Error("NFL snapshot/standings missing or old rankings tab retained");
for (const player of [mvp.offense, mvp.defense].filter(Boolean)) {
  if (!nflHtml.includes(player.name) || !nflHtml.includes(player.reason.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#x27;"))) {
    throw new Error("MVP names and explanations must be prerendered");
  }
}
const nhlHtml = await htmlText("out/nhl/index.html");
if (!nhlHtml.includes('id="division-standings"') || nhlHtml.includes('id="rankings-tab"') ||
    hockey.teams.some(team => !nhlHtml.includes(team.name))) throw new Error("NHL standings must be prerendered");

const hubHtml = await htmlText("out/index.html");
await access("out/rundown.webp");
if (!hubHtml.includes('class="leaders-strip"') || !hubHtml.includes("rundown.webp")) throw new Error("Missing home illustration or weekly leaders");
for (const league of ["nfl","nhl","mlb","nba"]) {
  const dashboard = await htmlText(`out/${league}/index.html`);
  if (!dashboard.includes("Jump to a stat")) throw new Error(`Missing shortcuts on ${league}`);
  for (const [,id] of dashboard.matchAll(/<a href="#([^"]+)"/g)) {
    if (!dashboard.includes(`id="${id}"`)) throw new Error(`Broken ${league} shortcut to ${id}`);
  }
}
if (!hubHtml.includes("NFL") || !hubHtml.includes("NHL") || hubHtml.includes("Loading league snapshot")) throw new Error("Home snapshot missing");
console.log("Rendered league standings, rankings, stats and MVP explanations verified without JavaScript");

for (const html of [nflHtml, nhlHtml]) {
  if (!html.includes('id="opponent-performance"') || !html.includes("Offense above expectation") || !html.includes("Defensive suppression")) {
    throw new Error("Opponent-adjusted metrics must appear in exported league HTML");
  }
}
console.log("Opponent-adjusted performance sections verified in league HTML");

const baseball = validateBaseballSnapshot(JSON.parse(await readFile("out/data/mlb/current.json", "utf8")));
const mlbHtml = await htmlText("out/mlb/index.html");
for (const id of ["division-standings", "league-leaders", "hitting-teams", "pitching-teams"]) {
  if (!mlbHtml.includes(`id="${id}"`)) throw new Error(`MLB section missing: ${id}`);
}
if (baseball.teams.some(t => !mlbHtml.includes(t.name.replaceAll("&", "&amp;"))) ||
    !mlbHtml.includes("Player home-run leader") || !mlbHtml.includes("Player batting-average leader") || !hubHtml.includes('id="mlb-board"')) throw new Error("MLB snapshot missing from exported HTML");
console.log("MLB regular-season JSON, division standings, team stats and player leaders verified");

if (!nhlHtml.includes('id="scoring-teams"')) throw new Error("NHL scoring section missing");
if (nhlHtml.includes('id="goaltending-teams"') || nhlHtml.includes('id="goaltending-tab"')) throw new Error("Removed NHL goaltending tab still rendered");
const goalieSnapshot = JSON.parse(await readFile("public/data/nhl/current.json", "utf8"));
for (const goalie of [...(goalieSnapshot.mvps?.firstRunnersUp ?? []), ...(goalieSnapshot.mvps?.secondRunnersUp ?? [])]) if (!nhlHtml.includes(goalie.name)) throw new Error(`NHL goalie runner-up missing: ${goalie.name}`);
for (const team of hockey.teams) if (!Array.isArray(team.players) || !Array.isArray(team.goalies)) throw new Error("NHL club JSON missing");
console.log("NHL scoring, expandable player points, and goaltending JSON verified");

for (const [snapshot,html] of [[baseball,mlbHtml],[hockey,nhlHtml]]) {
  if (!snapshot.mvps || !html.includes('id="league-mvps"')) throw new Error("League MVP snapshot/markup missing");
  for (const pick of [...snapshot.mvps.first,...snapshot.mvps.second]) if (!html.includes(pick.name.replaceAll("&","&amp;"))) throw new Error("League MVP name not prerendered");
}
console.log("MLB and NHL MVP snapshots and prerendered cards verified");

for (const [html, first] of [[nflHtml, "league-stats"], [nhlHtml, "league-leaders"], [mlbHtml, "league-leaders"]]) {
  if (html.indexOf(`id="${first}"`) > html.indexOf('id="division-standings"') || !html.includes("Current season by the numbers")) throw new Error("Season summary must precede standings");
}
if (nflHtml.indexOf('id="division-standings"') > nflHtml.indexOf('id="playoff-picture"')) throw new Error("NFL standings must precede playoff picture");
console.log("Season summaries first and NFL standings before playoff picture verified");

if (baseball.seasonComplete) {
  if (baseball.playoffSeeds?.length !== 12 || !mlbHtml.includes('id="playoff-seeding"') || mlbHtml.indexOf('id="playoff-seeding"') < mlbHtml.indexOf('id="division-standings"')) throw new Error("MLB opening seeds missing or misplaced");
  for (const seed of baseball.playoffSeeds) if (!mlbHtml.includes(baseball.teams.find(t=>t.id===seed.id).name)) throw new Error("MLB opening team missing");
}
console.log("MLB completed-season opening playoff seeding verified");

for(const html of [nflHtml,nhlHtml,mlbHtml]) {
  if (!html.includes('id="standings-panel"') || !html.includes('id="standings-tab"') || !html.includes('aria-selected="true" aria-controls="dashboard-panel"')) throw new Error("Standings tab or default dashboard missing");
}
for(const id of ["hitting-panel","pitching-panel"]) if(!mlbHtml.includes(`id="${id}"`)) throw new Error("MLB team stats tab missing");
if(!nhlHtml.includes('id="playoff-picture"') || hockey.teams.some(t=>!Number.isInteger(t.divisionRank)||!Number.isInteger(t.conferenceRank))) throw new Error("NHL playoff picture/ranks missing");
console.log("Default dashboards, standings/playoff tabs, and separate MLB stats tabs verified");

for(const [html,expected] of [[nflHtml,["dashboard","standings","leaders"]],[nhlHtml,["dashboard","standings","scoring"]],[mlbHtml,["dashboard","standings","hitting","pitching"]]]) {
  const ids=[...html.matchAll(/<button[^>]*id="([^"]+)-tab"[^>]*role="tab"/g)].map(m=>m[1]);
  if(JSON.stringify(ids)!==JSON.stringify(expected)) throw new Error("Inconsistent league tab order");
}
const goals=hockeyGoalBreakdown(hockey.teams);
if(!nhlHtml.includes('id="goal-breakdown"') || !nhlHtml.includes(`${goals.total} total goals: ${goals.powerPlay} power play, ${goals.shorthanded} short handed, ${goals.other} other`)) throw new Error("NHL goal donut missing from dashboard HTML");
console.log("Consistent league tab order and stored NHL goal-situation donut verified");

await access("out/league-snapshot-logo.png");
for (const [route, league] of [["", null], ["nfl/", "NFL"], ["nhl/", "NHL"], ["mlb/", "MLB"]]) {
  const page = await readFile(`out/${route}index.html`, "utf8");
  if (!page.includes("League Snapshot") || !page.includes("league-snapshot-logo.png") || /League Pulse|league pulse|jays-logo\.png/.test(page)) throw new Error(`Stale branding on ${route || "home"}`);
  if (league && !new RegExp(`id="dashboard-tab"[^>]*>${league} Snapshot<`).test(page.replace(/<svg[\s\S]*?<\/svg>/g, ""))) throw new Error(`Missing ${league} Snapshot tab`);
}
console.log("League Snapshot branding, logo and league tab labels verified");

for (const league of ["nfl", "nhl", "mlb", "nba"]) {
  const article = await htmlText(`out/${league}/power-rankings/index.html`);
  if (/â[€€“™]|Ã/.test(article)) throw new Error("Broken weekly article text encoding");
  if (!article.includes("jays-logo.png") || !article.includes("Power Rankings") || !article.includes("weekly-column") || article.includes("Refresh")) throw new Error(`Invalid weekly column: ${league}`);
  if (league !== "nba" || article.includes("Rankings as of")) {
    const post = JSON.parse(await readFile(`content/power-rankings/${league}.json`, "utf8"));
    if (post.ready && (!hubHtml.includes(post.teams[0].name) || !article.includes("Find your team"))) throw new Error(`Missing weekly leader or team directory for ${league}`);
    if (post.ready && ((article.match(/class="weekly-team-story"/g) ?? []).length!==post.teams.length || !article.includes("Rankings as of") || !article.includes('class="weekly-team-stats"'))) throw new Error(`Weekly rankings must be prerendered with expandable stats: ${league}`);
    for (const team of post.teams) if (!article.includes(team.name)) throw new Error("Weekly ranked team missing");
  }
}
console.log("Dated weekly columns, portrait branding, expandable stats and removal of rankings tabs verified");

for(const [html,ids] of [[nflHtml,["leaders-panel","player-leaders"]],[nhlHtml,["scoring-leaders"]],[mlbHtml,["hitting-leaders","pitching-leaders"]]]) for(const id of ids) if(!html.includes(`id="${id}"`)) throw new Error(`Missing player leaders: ${id}`);
console.log("Stored regular-season player leader sections verified");

const sitemap = await readFile("out/sitemap.xml", "utf8");
const robots = await readFile("out/robots.txt", "utf8");
const sitemapRoot = siteUrl;
const sitemapPaths = ["", "nfl/", "nhl/", "mlb/", "nba/"];
for(const league of ["nfl","nhl","mlb","nba"]) {
  let post; try { post=JSON.parse(await readFile(`content/power-rankings/${league}.json`,"utf8")); } catch(error) { if(league!=="nba" || error.code!=="ENOENT") throw error; }
  if(post?.ready) sitemapPaths.push(`${league}/power-rankings/`);
}
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
if (!sitemap.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"') || sitemapUrls.length !== sitemapPaths.length || new Set(sitemapUrls).size !== sitemapUrls.length || sitemapPaths.some(path => !sitemapUrls.includes(`${sitemapRoot}${path}`)) || !robots.includes(`Sitemap: ${sitemapRoot}sitemap.xml`)) throw new Error("Invalid exported sitemap or robots sitemap reference");
console.log("Sitemap includes every indexable page and robots references it");
await import("./verify-seo.mjs");

const { validateBasketballSnapshot } = await import("../lib/nba-model.ts");
const nba=validateBasketballSnapshot(JSON.parse(await readFile("out/data/nba/current.json","utf8")));
const nbaHtml=await htmlText("out/nba/index.html");
if(nba.teams.some(t=>!nbaHtml.includes(t.name)) || !nbaHtml.includes('id="standings-panel"') || !nbaHtml.includes("Current season by the numbers") || hubHtml.includes("Snapshot coming soon")) throw new Error("NBA standings/dashboard must be prerendered");
console.log("NBA standings, snapshot and home card verified");

const { nbaPlayerLeaders, nbaMvpCandidates } = await import("../lib/nba-player-stats.ts");
const { rankBasketballTeams } = await import("../lib/nba-model.ts");
if(!nba.playerStats || !nbaHtml.includes('id="stats-panel"') || !nbaHtml.includes('id="stats-tab"') || !nbaHtml.includes('id="league-mvps"')) throw new Error("NBA player stats or MVP markup missing");
const escapeHtml = value=>value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#x27;");
for(const rows of Object.values(nbaPlayerLeaders(nba.playerStats,nba.teams))) for(const player of rows) if(!nbaHtml.includes(escapeHtml(player.name))) throw new Error("NBA player leader must be prerendered");
const candidates=nbaMvpCandidates(nba.playerStats,rankBasketballTeams(nba.teams));
if(candidates.length>=2 && !nbaHtml.includes(escapeHtml(candidates[0].name))) throw new Error("NBA MVP must be prerendered");
console.log("NBA per-game player leaders and team-weighted all-around MVP verified");

const { basketballScoringBreakdown } = await import("../lib/nba-scoring.ts");
const scoring=basketballScoringBreakdown(nba.playerStats.scoring,nba.teams.reduce((n,t)=>n+t.pointsFor,0));
if(!nbaHtml.includes('id="scoring-breakdown"') || !nbaHtml.includes(`${scoring.total} total points: ${scoring.freeThrows} from free throws, ${scoring.threePointers} from three-pointers, ${scoring.twoPointers} from two-point field goals`)) throw new Error("NBA scoring donut missing or mismatched in dashboard HTML");
console.log("NBA scoring-type points donut matches league scoring totals");

const { basketballPlayoffPicture } = await import("../lib/nba-playoffs.ts");
if(!nbaHtml.includes('id="playoff-picture"') || nbaHtml.indexOf('id="playoff-picture"')<nbaHtml.indexOf('id="division-standings"') || nbaHtml.indexOf('id="playoff-picture"')>nbaHtml.indexOf('id="stats-panel"')) throw new Error("NBA playoff picture must follow standings inside the standings tab");
for(const side of basketballPlayoffPicture(nba.teams)) {
  for(const team of [...side.direct,...side.playIn]) if(!nbaHtml.includes(team.name)) throw new Error("NBA postseason team missing from export");
}
for(const text of ["Winner of 7 vs. 8","Winner of final play-in game","Final play-in game","Outside the play-in"]) if(!nbaHtml.includes(text)) throw new Error("NBA playoff/play-in format missing from export");
console.log("NBA playoff picture and undecided play-in seeds verified below standings");
