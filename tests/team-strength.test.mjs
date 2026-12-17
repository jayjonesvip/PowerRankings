import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSnapshots } from "../lib/rankings.ts";

function game(week,homeId,awayId,homeScore,awayScore) {
  return {id:String(week),week,homeId,awayId,homeAbbreviation:homeId,awayAbbreviation:awayId,homeScore,awayScore};
}
const quality = games => buildSnapshots(games).at(-1).teams.find(t=>t.id==="A").components.quality;

test("NFL opponent strength starts neutral, then rewards success against other teams",()=>{
  const win=game(1,"A","B",21,14);
  const neutral=quality([win]);
  assert.equal(neutral, 40 + 0.2*(50+50*Math.tanh(7/14)));
  const strong=quality([win,game(2,"B","C",35,7)]);
  assert.ok(strong>neutral && strong-neutral<=40/3);
  assert.ok(quality([win,game(2,"B","C",7,35)])<neutral);
  assert.equal(quality([win,game(2,"B","C",14,14)]),neutral);
});

test("NFL rematches cannot inflate win quality, and larger wins never reduce it",()=>{
  const wins=[game(1,"A","B",24,17),game(2,"B","C",27,10)];
  assert.equal(quality([...wins,game(3,"B","A",55,3)]),quality(wins));
  assert.ok(quality([game(1,"A","B",45,17),wins[1]])>quality(wins));
  const later=buildSnapshots([...wins,game(3,"B","D",23,0)]);
  assert.deepEqual(later[1],buildSnapshots(wins)[1]);
});
