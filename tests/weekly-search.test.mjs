import { test } from "node:test";
import assert from "node:assert/strict";
import { weeklySearchText } from "../lib/weekly-rankings.ts";

const post = {
  ready:true, asOf:"2026-12-16T01:00:00Z", publishedAt:"2026-12-17T14:00:00Z",
  teams:[{name:"Leaders"},{name:"Second"},{name:"Third"}],
};

test("weekly metadata uses the Eastern ranking date and the readable NBA and NHL season",()=>{
  for(const [league,season] of [["nhl",20262027],["nba",2027]]) {
    const {title,description}=weeklySearchText(league,{...post,season});
    assert.match(title,/Dec 15, 2026/);
    assert.match(description,/Leaders.*2026–27.*Second.*Third/);
  }
});

test("NFL weeks, final baseball rankings and unpublished previews have distinct search titles",()=>{
  assert.match(weeklySearchText("nfl",{...post,season:2026,week:14}).title,/2026 Week 14/);
  assert.match(weeklySearchText("mlb",{...post,season:2026,seasonComplete:true}).title,/Final 2026/);
  assert.match(weeklySearchText("nba",null).description,/NBA/);
});
