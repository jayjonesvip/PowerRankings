import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validateWeek } from "../scripts/refresh-nfl.mjs";
test("malformed upstream data fails validation", () => {
  assert.throws(() => validateWeek({}));
  assert.throws(() => validateWeek({ events: [{ id: "123" }] }));
  assert.deepEqual(validateWeek({ events: [] }), { events: [] });
});
test("NFL archive rejects a current season repeated under a past year or another week", () => {
  const board = {season:{year:2026,type:2},week:{number:2},events:[{season:{year:2026},week:{number:2}}]};
  assert.throws(()=>validateWeek(board,2025,2),/Wrong NFL season/);
  assert.throws(()=>validateWeek(board,2026,1),/Wrong NFL season/);
  board.events[0].season.year=2025;
  assert.throws(()=>validateWeek(board,2026,2),/Wrong NFL season/);
  assert.deepEqual(validateWeek({events:[]},2027,1).events,[]);
});
test("browser data modules contain no remote provider or fallback", async () => {
  for (const file of ["lib/rankings.ts", "lib/dashboard-data.ts", "lib/local-data.ts", "components/nfl-league-mvps.tsx"]) {
    assert.doesNotMatch(await readFile(file, "utf8"), /https?:\/\//);
  }
});
