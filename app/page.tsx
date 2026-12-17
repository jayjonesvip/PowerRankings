import { buildNflSnapshot, buildHockeySnapshot, buildBaseballSnapshot, buildBasketballSnapshot } from "@/lib/build-snapshot";
import { PageSeo } from "@/components/page-seo";
import { descriptions } from "@/lib/seo";
import SportsHub from "./sports-hub";
import { readWeeklyPost } from "@/lib/weekly-posts";
import { ArrowUpRight, Trophy } from "lucide-react";

async function WeeklyLeaders() {
  const leagues = ["nfl","nhl","mlb","nba"] as const;
  const posts = await Promise.all(leagues.map(readWeeklyPost));
  return <section className="leaders-strip" aria-label="Weekly power ranking leaders">
    <div className="strip-heading">
      <Trophy aria-hidden="true" />
      <div><span>Jay’s weekly column</span><h2>Power rankings</h2></div>
    </div>
    {leagues.map((league,i) => {
      const post = posts[i];
      const top = post?.ready ? post.teams[0] : null;
      return <a key={league} href={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/${league}/power-rankings/`}>
        <span>{league.toUpperCase()} {top ? "No. 1" : ""}{post?.seasonComplete ? " · Final" : ""}<ArrowUpRight aria-hidden="true" /></span>
        <strong>{top?.name ?? "First edition pending"}</strong>
        {top && <small>{top.record} <i>·</i> <b>Index {top.score.toFixed(1)}/100</b></small>}
      </a>;
    })}
  </section>;
}
export default async function Page() {
  const [initial, initialHockey, initialBaseball, initialBasketball] = await Promise.all([buildNflSnapshot(), buildHockeySnapshot(), buildBaseballSnapshot(), buildBasketballSnapshot()]);
  return <><PageSeo path="" name="League Snapshot" description={descriptions.home} /><SportsHub initial={initial} initialHockey={initialHockey} initialBaseball={initialBaseball} initialBasketball={initialBasketball}><WeeklyLeaders /></SportsHub></>;
}
