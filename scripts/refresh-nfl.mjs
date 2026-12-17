import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

import { latestPlayedSeason } from "./season-lifecycle.mjs";

function matchesWeek(payload, season, week) {
  return payload.season?.year === season && payload.week?.number === week &&
    Array.isArray(payload.events) && payload.events.every(e => e.season?.year === season && e.week?.number === week);
}

export function validateWeek(payload, season, week) {
  if (payload.season?.type != null && payload.season.type !== 2) throw new Error("Not an NFL regular-season scoreboard");
  if (!Array.isArray(payload.events)) throw new Error("Invalid scoreboard");
  // Before the schedule is released, ESPN returns an empty list without season metadata.
  if (season != null && payload.events.length && !matchesWeek(payload, season, week)) throw new Error(`Wrong NFL season or week for ${season} week ${week}`);
  const ids = new Set();
  for (const e of payload.events) {
    if (e.season?.type != null && e.season.type !== 2) throw new Error("Not a regular-season game");
    const teams = e.competitions?.[0]?.competitors;
    if (!/^\d+$/.test(e.id) || ids.has(e.id) || !Number.isFinite(Date.parse(e.date)) ||
        typeof e.status?.type?.completed !== "boolean" || teams?.length !== 2 ||
        !teams.some(t => t.homeAway === "home") || !teams.some(t => t.homeAway === "away") ||
        teams.some(t => !t.team?.id || !t.team?.displayName || !t.team?.abbreviation ||
          (e.status.type.completed && (t.score == null || !Number.isFinite(Number(t.score)))))) {
      throw new Error("Malformed game");
    }
    ids.add(e.id);
  }
  return payload;
}

async function request(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
      return await response.json();
    } catch (error) {
      if (attempt === 2) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
}

export async function refresh() {
  const root = resolve("public/data/nfl");
  const year = new Date().getUTCFullYear();
  const active = new Date().getUTCMonth() < 2 ? year - 1 : year;
  const endpoint = "https://site.api.espn.com/apis/site/v2/sports/football/nfl";
  const pending = [];
  const manifests = [];
  for (let season = 2022; season <= active; season++) {
    const dir = join(root, String(season));
    let previous;
    try { previous = JSON.parse(await readFile(join(dir, "manifest.json"), "utf8")); } catch {}
    const archived = (season < active || previous?.seasonComplete) && previous?.schemaVersion === 1;
    let refreshed = false;
    let count = 0;
    let completed = 0;
    for (let week = 1; week <= 18; week++) {
      const filename = join(dir, `week-${week}.json`);
      // ESPN uses dates for the scoreboard year. Older caches can repeat the current season.
      const cached = archived && JSON.parse(await readFile(filename, "utf8"));
      const reuse = cached && matchesWeek(cached, season, week);
      if (!reuse) refreshed = true;
      const payload = validateWeek(reuse ? cached
        : await request(`${endpoint}/scoreboard?dates=${season}&seasontype=2&week=${week}&limit=100`), season, week);
      count += payload.events.length;
      pending.push([filename, payload]);
      const finals = payload.events.filter(e => e.status.type.completed);
      completed += finals.length;
      for (let i = 0; i < finals.length; i += 4) {
        await Promise.all(finals.slice(i, i + 4).map(async event => {
          const filename = join(dir, "summaries", `${event.id}.json`);
          const summary = reuse ? JSON.parse(await readFile(filename, "utf8"))
            : await request(`${endpoint}/summary?event=${event.id}`);
          if (!Array.isArray(summary.scoringPlays)) throw new Error(`Missing scoring plays: ${event.id}`);
          const players = summary.boxscore?.players ?? summary.players;
          pending.push([filename, { scoringPlays: summary.scoringPlays, ...(players ? { players } : {}) }]);
        }));
      }
    }
    if (season < active && !count) throw new Error(`Empty schedule: ${season}`);
    if (previous && (count < previous.events || completed < (previous.completed || 0))) {
      throw new Error(`Refusing a truncated season: ${season}`);
    }
    const manifest = { schemaVersion: 1, season, updatedAt: refreshed ? new Date().toISOString() : previous.updatedAt, events: count, completed, seasonComplete: count > 0 && completed === count };
    manifests.push(manifest);
    pending.push([join(dir, "manifest.json"), manifest]);
    console.log(`Validated ${season}: ${count} games`);
  }
  const selected = latestPlayedSeason(manifests);
  // Cached snapshots from older sync versions may lack retained player boxes.
  for (const [filename, payload] of pending) {
    if (filename.startsWith(join(root, String(selected.season), "summaries")) && !payload.players) {
      const id = filename.split(/[\\/]/).at(-1).replace(".json", "");
      const summary = await request(`${endpoint}/summary?event=${id}`);
      if (summary.boxscore?.players?.length !== 2) throw new Error(`Missing retained player boxes: ${id}`);
      payload.players = summary.boxscore.players;
    }
  }
  pending.push([join(root, "current.json"), { ...selected, completedGames: selected.completed }]);
  // No files change until all upstream requests and validations succeed.
  for (const [filename, payload] of pending) {
    await mkdir(resolve(filename, ".."), { recursive: true });
    await writeFile(filename, JSON.stringify(payload));
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await refresh();
