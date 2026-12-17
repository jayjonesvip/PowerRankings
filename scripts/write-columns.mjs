import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";
import { validateWeeklyPost } from "../lib/weekly-rankings.ts";
import { rankingChanges, resultsSince } from "../lib/weekly-column.ts";

const git = (...args) => execFileSync("git", args, {encoding:"utf8"}).trim();
const file = league => `content/power-rankings/${league}.json`;
const read = async path => JSON.parse(await readFile(path,"utf8"));

function previousEdition(current) {
  const path = file(current.league);
  for (const rev of git("log","--format=%H","--",path).split("\n")) {
    const post = JSON.parse(git("show",rev+":"+path));
    if (post.slot >= current.slot) continue;
    return post.season===current.season && post.ready ? post : null;
  }
  return null;
}

export function columnFacts(post, previous) {
  const movements = rankingChanges(post.teams);
  const byId = new Map(previous?.teams.map(t=>[t.id,t]) ?? []);
  const [leader,runnerUp] = post.teams;
  const homers = team => Number(team.stats.find(s=>s.label==="Home runs")?.value);
  return {
    edition:post.slot, final:post.seasonComplete, asOf:post.asOf, week:post.week,
    priorEdition:previous?.slot ?? null, games:post.completedGames, method:post.methodology,
    leadInIndexPoints:+(leader.score-runnerUp.score).toFixed(1),
    homeRunGapBetweenTopTwo:post.league==="mlb" ? Math.abs(homers(leader)-homers(runnerUp)) : undefined,
    ...Object.fromEntries(Object.entries(movements).map(([key,group])=>[key,group.map(t=>t.name)])),
    teams:post.teams.map(t=>{
      const old=byId.get(t.id);
      if (old && old.rank-t.rank!==t.movement) throw new Error("Prior edition does not match movement");
      return { name:t.name, abbreviation:t.abbreviation, rank:t.rank, record:t.record,
        priorRank:old?.rank, priorRecord:old?.record, index:+t.score.toFixed(1),
        movement:t.movement, recordSincePrior:resultsSince(t,previous?.teams??[]),
        stats:Object.fromEntries(t.stats.slice(2).map(s=>[s.label,s.value])),
        latestFirst:t.recent };
    }),
  };
}

// The CLI may add a version notice, code fences or a footer even in silent mode.
export function parseReply(reply) {
  // The terminal renderer hard-wraps at spaces, including inside JSON strings.
  const raw=stripVTControlCharacters(reply).replace(/[ \t]*[\r\n]+\s*/g," ");
  const result={};
  for (const match of raw.matchAll(/"(nba|nfl|nhl|mlb)"\s*:\s*\{/gi)) {
    const start=match.index+match[0].length-1;
    const end=raw.indexOf("}",start);
    if (end<0) continue;
    try {
      const body=raw.slice(start,end+1).replace(/,\s*([}\]])/g,"$1");
      const {headline,paragraphs}=JSON.parse(body);
      result[match[1].toLowerCase()]={headline,paragraphs};
    } catch { /* One malformed league should not discard the others. */ }
  }
  return result;
}

export function checkedCopy(copy, facts) {
  if (!copy || typeof copy.headline!=="string" || copy.headline.length<8 || copy.headline.length>125 ||
      !Array.isArray(copy.paragraphs) || copy.paragraphs.length<3 || copy.paragraphs.length>5 ||
      copy.paragraphs.some(p=>typeof p!=="string" || p.trim().length<20)) throw new Error("Invalid column shape");
  const introduction=copy.paragraphs.map(p=>p.trim()).join("\n\n");
  const text=copy.headline+" "+introduction;
  if (text.length>2200 || /[<>`]|https?:|www\.|\[.+\]\(|##|\*\*/i.test(text) || /[\r\n]/.test(copy.headline)) throw new Error("Invalid article text");
  // Model prose is never allowed to edit the ranking data or supply arbitrary links.
  const stats=JSON.stringify(facts);
  const numbers=s=>(s.match(/\d+(?:\.\d+)?|\.\d+/g)??[]).map(Number);
  const allowed=new Set([...numbers(stats),10,1,2,3,4,5,100]);
  if (numbers(text.replace(/(\d),(?=\d{3}\b)/g,"$1")).some(n=>!allowed.has(n))) throw new Error("Unverified number");
  const scores=s=>s.replaceAll("-","–").match(/\b\d+–\d+(?:–\d+)?\b/g)??[];
  const records=new Set(facts.teams.flatMap(t=>scores(JSON.stringify([t.record,t.priorRecord,t.recordSincePrior,t.latestFirst]))));
  if (scores(text).some(score=>!records.has(score))) throw new Error("Unverified record or game score");
  const leader=facts.teams[0].name.split(" ");
  if(![leader[0],leader.at(-1)].some(n=>text.includes(n))) throw new Error("Missing league leader");
  return {headline:copy.headline.trim(),introduction};
}

async function run(mode,path) {
  if(!["preview","draft","apply"].includes(mode)||!path) throw new Error("Expected preview, draft or apply and a JSON path");
  const applying=mode==="apply";
  const head=git("rev-parse","HEAD");
  const saved=applying ? await read(path) : null;
  if (applying && head!==saved.commit) throw new Error("Draft belongs to another commit");
  const facts={}, editions={};
  for(const league of ["nba","nfl","nhl","mlb"]) {
    const post=validateWeeklyPost(await read(file(league)));
    if (!post.ready || post.league!==league) continue;
    if (mode!=="preview" && !git("diff","--name-only","HEAD^","HEAD","--",file(league))) continue;
    const previous=previousEdition(post);
    facts[league]=columnFacts(post,previous);
    editions[league]=post;
  }
  if (!Object.keys(facts).length) throw new Error("No ready editions");
  let drafts=saved?.drafts;
  if (!applying) {
    const prompt=await readFile("prompts/weekly-column.md","utf8");
    const dir=await mkdtemp(join(tmpdir(),"weekly-writer-"));
    try {
      const result=execFileSync("copilot",["-p",prompt+"\n\nLeague data follows.\n"+JSON.stringify(facts),
        "--silent","--no-color","--no-auto-update","--no-custom-instructions","--disable-builtin-mcps",
        "--stream","off","--available-tools"],{cwd:dir,encoding:"utf8",timeout:180000,
        env:{PATH:process.env.PATH,HOME:dir,GITHUB_TOKEN:process.env.GITHUB_TOKEN,CI:"true"}});
      const clean = result.replaceAll(process.env.GITHUB_TOKEN,"[redacted]");
      drafts=parseReply(clean);
      console.log("Decoded leagues:",Object.keys(drafts).join(", ") || "none","response characters:",clean.length);
      if(mode==="preview" && Object.keys(drafts).length!==Object.keys(facts).length) {
        // Manual previews only. Never render or execute undecoded model output.
        await writeFile(path+".txt",stripVTControlCharacters(clean).slice(0,18000));
      }
    } finally {
      await rm(dir,{recursive:true,force:true});
    }
  }
  const accepted={};
  for(const [league,post] of Object.entries(editions)) {
    try {
      const copy=checkedCopy(drafts[league],facts[league]);
      accepted[league]=drafts[league];
      if (applying) await writeFile(file(league),JSON.stringify(validateWeeklyPost({...post,...copy}),null,2)+"\n");
      console.log(`${league}: ${applying?"applied":"checked"}`);
    } catch(error) { console.warn(`::warning::${league} kept its original column (${error.message})`); }
  }
  if(!applying) await writeFile(path,JSON.stringify({commit:head,drafts:mode==="preview"?drafts:accepted},null,2));
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  run(process.argv[2],process.argv[3]).catch(error=>{
    console.error("Weekly writer failed. The published rankings are unchanged.",error.code??error.status??error.name);
    process.exitCode=1;
  });
}
