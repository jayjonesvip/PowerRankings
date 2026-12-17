import type { RankingLeague, WeeklyTeam } from "./weekly-rankings";

const list = new Intl.ListFormat("en-US", { type:"conjunction" });
const names = (teams: WeeklyTeam[]) => list.format(teams.map(t => `the ${t.name}`));
const before = (t: WeeklyTeam) => t.rank + (t.movement ?? 0);
const places = (n: number) => `${Math.abs(n)} ${Math.abs(n)===1 ? "spot" : "spots"}`;
const stat = (t: WeeklyTeam, label: string) => t.stats.find(s => s.label===label)?.value;

export function rankingChanges(teams: WeeklyTeam[]) {
  const compared = teams.filter(t => t.movement !== null);
  const up = Math.max(0,...compared.map(t => t.movement!));
  const down = Math.min(0,...compared.map(t => t.movement!));
  return {
    entrants: compared.filter(t => t.rank<=10 && before(t)>10),
    exits: compared.filter(t => t.rank>10 && before(t)<=10),
    risers: compared.filter(t => up>0 && t.movement===up),
    sliders: compared.filter(t => down<0 && t.movement===down),
  };
}

// A record change is meaningful only across two snapshots of the same season.
export function resultsSince(team: WeeklyTeam, previous: WeeklyTeam[]) {
  const prior = previous.find(t => t.id===team.id);
  if (!prior) return null;
  const [wins,losses,extra=0] = team.record.split("–").map(Number);
  const [w,l,e=0] = prior.record.split("–").map(Number);
  const delta = [wins-w,losses-l,extra-e];
  if (delta.some(n => !Number.isInteger(n) || n<0) || !delta.some(Boolean)) return null;
  if (team.record.split("–").length===2) delta.pop();
  return delta.join("–");
}

function detail(team: WeeklyTeam, league: RankingLeague) {
  const scoring = stat(team,"Scoring margin per game");
  const goals = stat(team,"Goals scored / allowed");
  const runs = stat(team,"Runs scored / allowed");
  const game = team.recent?.[0]?.match(/^([WLT]) (\S+) (\d+–\d+)$/);
  if (league==="nfl" && game) {
    const [,result,opponent,score] = game;
    return `Their latest game was a ${score} ${result==="W"?"win over":result==="L"?"loss to":"tie with"} ${opponent}.`;
  }
  if (league==="nba" && scoring) return `Their scoring margin is ${scoring} points per game.`;
  if (league==="nhl" && goals) {
    const [scored,allowed] = goals.split(" / ");
    return `They’ve scored ${scored} goals and allowed ${allowed}.`;
  }
  if (league==="mlb" && runs) {
    const [scored,allowed] = runs.split(" / ");
    return `They’ve scored ${scored} runs and allowed ${allowed}.`;
  }
  return "";
}

function race(teams: WeeklyTeam[], final: boolean) {
  const [first,second] = teams;
  const gap = first.score-second.score;
  const distance = gap<0.05 ? "less than a tenth of an index point" : `${gap.toFixed(1)} index ${gap.toFixed(1)==="1.0"?"point":"points"}`;
  const verb = final ? "finish" : first.movement===0 ? "stay" : first.movement ? "move up to" : "start";
  return `The ${first.name} ${verb} No. 1 at ${first.record}, ${distance} ahead of the ${second.name}. ${gap<1 ? "I’d leave the eraser handy." : ""}`.trim();
}

export function writeWeeklyColumn(league: RankingLeague, teams: WeeklyTeam[], previous: WeeklyTeam[], final: boolean) {
  const [first,second] = teams;
  const { entrants, exits, risers, sliders } = rankingChanges(teams);
  const paragraphs: string[] = [];
  const leader = race(teams,final);
  const period = final ? "finish" : "sit";
  let headline: string;
  const featured = new Set<string>();
  if (!risers.length) {
    headline = final ? `The ${first.name} finish on top` : first.movement===null
      ? `The ${first.name} set the early pace` : `The ${first.name} hold first as everyone stays put`;
    paragraphs.push(leader);
    if (first.movement!==null) paragraphs.push("I checked the numbers twice. Every team is exactly where we left it. Apparently everyone likes their seat.");
    else paragraphs.push(`Here’s the case for the ${first.name}. ${detail(first,league)} The ${second.name} ${period} second at ${second.record}, with the ${teams[2].name} in third.`);
  } else {
    const mover = entrants[0] ?? risers[0];
    featured.add(mover.id);
    const rise = mover.movement!;
    const record = resultsSince(mover,previous);
    const lead = entrants.length ? (mover.rank<10
      ? `The ${mover.name} could have stopped at No. 10. Apparently that was too modest.`
      : `The ${mover.name} got the last seat in the top 10. It counts just as much as the other nine.`)
      : `Nobody left the top 10. The ${mover.name} ${risers.length>1 ? "tied for" : "made"} the biggest jump on the board.`;
    headline = first.movement && first.movement>0 ? `The ${first.name} take over at No. 1`
      : entrants.length ? `The ${mover.name} break into the top 10 at No. ${mover.rank}`
      : `The ${mover.name} climb ${places(rise)} to No. ${mover.rank}`;
    const move = `They ${record && league!=="nfl" ? "went "+record+" and " : ""}climbed from No. ${before(mover)} to No. ${mover.rank}.`;
    paragraphs.push(`${lead} ${move} ${detail(mover,league)}`.trim());
    if (exits.length) {
      const other = entrants.slice(1);
      exits.forEach(t => featured.add(t.id));
      const entry = other.length ? `Also new to the top 10 this week are ${names(other)}. ` : "";
      const departures = exits.map(t => `the ${t.name} (No. ${before(t)} to No. ${t.rank})`);
      const comeback = exits[0].rank===11 ? " No. 11 is a pretty good place to start a comeback." : "";
      paragraphs.push(`${entry}That leaves ${list.format(departures)} outside the top 10.${comeback}`);
    }
    const extra = risers.find(t => !featured.has(t.id));
    const drop = sliders.find(t => !featured.has(t.id));
    const movers = [];
    if (extra) movers.push(`The ${extra.name} ${risers.length>1?"shared":"had"} the biggest climb, up ${places(extra.movement!)} to No. ${extra.rank}.`);
    if (drop) {
      const since = league==="nfl" ? null : resultsSince(drop,previous);
      movers.push(`The ${drop.name} slipped ${places(drop.movement!)} to No. ${drop.rank}${since ? " after going "+since : ""}.`);
    }
    if (movers.length) paragraphs.push(movers.join(" "));
    paragraphs.push(leader);
  }
  return {headline, introduction:paragraphs.join("\n\n")};
}
