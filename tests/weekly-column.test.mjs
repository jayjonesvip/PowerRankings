import { test } from "node:test";
import assert from "node:assert/strict";
import { rankingChanges, writeWeeklyColumn } from "../lib/weekly-column.ts";
import { checkedCopy, columnFacts, parseReply } from "../scripts/write-columns.mjs";

const board = () => Array.from({length:14},(_,i)=>({
  name:"Team "+String.fromCharCode(65+i), id:String(i+1), rank:i+1, score:80-i,
  movement:0, record:"12–6", stats:[],
}));
const swap = (teams,a,b) => {
  teams[a-1].movement=b-a;
  teams[b-1].movement=a-b;
};
test("CLI notices, fences and one malformed section cannot erase another league's article",()=>{
  const content={headline:"The top ten",paragraphs:["a","b","c"]};
  const reply='CLI banner\n```json\n{"nba":invalid, "NHL":'+JSON.stringify(content)+'}\n```\nDone';
  assert.deepEqual(parseReply(reply),{nhl:content});
  assert.deepEqual(parseReply("No article available."),{});
});
test("a terminal line wrap inside both headline and copy preserves word boundaries",()=>{
  const reply='{"nba":{"headline":"Six spots\r\napart","paragraphs":["A question\n for you.","Two.","Three."]}}';
  assert.deepEqual(parseReply(reply).nba,{headline:"Six spots apart",paragraphs:["A question for you.","Two.","Three."]});
});
test("top ten crossings include the cutoff, ties and multiple new teams",()=>{
  const teams=board();
  swap(teams,9,11); swap(teams,10,12);
  const {entrants,exits,risers,sliders}=rankingChanges(teams);
  assert.deepEqual(entrants.map(t=>t.rank),[9,10]);
  assert.deepEqual(exits.map(t=>t.rank),[11,12]);
  assert.deepEqual(entrants,risers);
  assert.deepEqual(exits,sliders);
  const story=writeWeeklyColumn("nba",teams,[],false).introduction;
  for(const team of [...entrants,...exits]) assert.ok(story.includes(team.name));
});
test("no churn, no prior data and a new leader do not imply false top ten exits",()=>{
  const teams=board();
  assert.match(writeWeeklyColumn("nhl",teams,[],false).introduction,/where we left/);
  swap(teams,1,3);
  assert.match(writeWeeklyColumn("nfl",teams,[],false).headline,/take over/);
  assert.deepEqual(rankingChanges(teams).exits,[]);
  const first=teams.map(t=>({...t,movement:null}));
  assert.doesNotMatch(writeWeeklyColumn("mlb",first,[],true).introduction,/climb|outside|where we left/);
});
test("a draft can supply only checked headline and paragraphs",()=>{
  const facts=columnFacts({teams:board()},null);
  const copy={headline:"The contenders close in",paragraphs:[
    "Team A still has first place.","Team B has a little work to do.","Team C is just behind them."
  ],teams:[]};
  assert.deepEqual(checkedCopy(copy,facts),{headline:copy.headline,introduction:copy.paragraphs.join("\n\n")});
  for(const headline of ["<script>untrusted</script>","A 999-point game","A 12–5 record","Buy at https://example.com",""]) {
    assert.throws(()=>checkedCopy({...copy,headline},facts));
  }
  assert.throws(()=>checkedCopy({...copy,paragraphs:[]},facts));
});
