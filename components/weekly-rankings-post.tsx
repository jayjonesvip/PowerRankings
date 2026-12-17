import { rankingChanges } from "@/lib/weekly-column";
import { HeaderNavigation } from "@/components/header-navigation";
import { PageSeo } from "@/components/page-seo";
import { siteUrl } from "@/lib/site-url";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { readWeeklyPost } from "@/lib/weekly-posts";
import { weeklySearchText, type RankingLeague, type WeeklyTeam } from "@/lib/weekly-rankings";
const base=process.env.NEXT_PUBLIC_BASE_PATH||"";
const title=(league:RankingLeague)=>`Jay’s ${league.toUpperCase()} Power Rankings`;
const date=(value:string)=>new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",month:"long",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"}).format(new Date(value));
const url=(league:RankingLeague)=>`${siteUrl}${league}/power-rankings/`;
export async function rankingPostMetadata(league:RankingLeague):Promise<Metadata> {
  const post=await readWeeklyPost(league);
  const {title:searchTitle,description}=weeklySearchText(league,post);
  const metadata=pageMetadata(`${league}/power-rankings/`,searchTitle,description,true);
  return {...metadata,robots:{index:Boolean(post?.ready),follow:true},icons:{icon:`${base}/jays-logo.png`,shortcut:`${base}/jays-logo.png`,apple:`${base}/jays-logo.png`},openGraph:{...metadata.openGraph,type:post?.ready ? "article" : "website",...(post?.publishedAt?{publishedTime:post.publishedAt,modifiedTime:post.publishedAt,authors:["Jay"]}:{})}};
}
function keepScoresTogether(text:string) {
  return text.split(/(\b\d+(?:[–-]\d+){1,2}\b|\bNo\. \d+)/g).map((part,i)=>
    i%2 ? <span key={i} className="weekly-score">{part}</span> : part);
}
function Movers({teams}: {teams: WeeklyTeam[]}) {
  const {entrants,exits,risers,sliders}=rankingChanges(teams);
  const rows: [string,WeeklyTeam[]][] = [
    ["Top three", teams.slice(0,3)], ["Into the top 10",entrants], ["Out of the top 10",exits],
    ["Biggest climb",risers], ["Biggest drop",sliders],
  ];
  return <section className="weekly-takeaways" aria-label="Rankings at a glance">
    <h2>At a glance</h2>
    {rows.map(([label,group])=>group.length>0 && <div className="move-row" key={label}>
      <strong>{label}</strong>
      <div>{group.map(team=><a key={team.id} href={`#team-${team.abbreviation.toLowerCase()}`}>
        {team.name} <b>{label==="Top three" ? "#"+team.rank : `${team.rank+team.movement!} → ${team.rank}`}</b>
      </a>)}</div>
    </div>)}
  </section>;
}

export async function WeeklyRankingsPost({league}:{league:RankingLeague}) {
  const post=await readWeeklyPost(league),upper=league.toUpperCase();
  const structured=post?.ready?{"@context":"https://schema.org","@type":"BlogPosting",headline:`${title(league)}: ${post.headline}`,description:post.introduction.split("\n\n")[0],articleBody:post.introduction,datePublished:post.publishedAt,dateModified:post.publishedAt,author:{"@type":"Person",name:"Jay"},publisher:{"@id":`${siteUrl}#organization`},url:url(league),image:[`${siteUrl}jays-logo.png`],inLanguage:"en-US",isPartOf:{"@id":`${siteUrl}#website`},mainEntityOfPage:{"@id":`${url(league)}#webpage`},about:{"@type":"ItemList",numberOfItems:post.teams.length,itemListElement:post.teams.map(t=>({"@type":"ListItem",position:t.rank,name:t.name,url:url(league)+"#team-"+t.abbreviation.toLowerCase()}))}}:null;
  const search=weeklySearchText(league,post);
  return <main className="weekly-post-page" data-column={league}><PageSeo path={`${league}/power-rankings/`} name={title(league)} description={search.description} league={league} />
    <header className="site-header"><a className="brand" href={`${base}/`} aria-label="League Snapshot home"><img className="brand-mark" src={`${base}/jays-logo.png`} alt="Jay’s portrait logo" width="52" height="52"/><span><b>{title(league)}</b><small>A LEAGUE SNAPSHOT COLUMN</small></span></a><HeaderNavigation><nav className="league-nav" aria-label="Leagues">{(["nfl","nhl","mlb","nba"] as const).map(s=><a key={s} href={`${base}/${s}/`}>{s.toUpperCase()}</a>)}</nav><span className="header-status">Weekly · Tuesdays at 9 AM ET</span></HeaderNavigation></header>
    {structured&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structured).replace(/</g,"\\u003c")}}/>}
    <article className="weekly-column">
      <a className="weekly-back" href={`${base}/${league}/`}>← {"Back to the "+upper+" snapshot"}</a>
      <header className="weekly-article-heading">
        <p className="eyebrow">{title(league)} · {post?.seasonComplete?"Final regular-season edition":"Weekly column"}</p>
        <h1>{keepScoresTogether(post?.headline??"The season’s story starts here")}</h1>
        {post?.ready&&post.publishedAt?<><p className="weekly-byline">By Jay · Published <time dateTime={post.publishedAt}>{date(post.publishedAt)}</time></p><p className="weekly-as-of">Rankings as of <time dateTime={post.asOf}>{date(post.asOf)}</time>{post.week?` · Through Week ${post.week}`:""} · {post.completedGames.toLocaleString("en-US")} completed games</p></>:<p className="weekly-byline">By Jay · First edition pending</p>}
        <div className="weekly-introduction">
          {(post?.introduction ?? "Weekly rankings will appear here on Tuesdays at 9 AM Eastern once the season has enough results.").split("\n\n").map((paragraph,i)=><p key={i}>{keepScoresTogether(paragraph)}</p>)}
        </div>
        <p className="weekly-cadence">{post?.seasonComplete?"These are the final rankings for the regular season.":"Rankings update Tuesdays at 9 AM Eastern. Standings refresh hourly."}</p>
        {post?.ready && <details className="team-directory">
          <summary>Find your team</summary>
          <nav aria-label="Jump to a team">{[...post.teams].sort((a,b)=>a.name.localeCompare(b.name)).map(team=>
            <a key={team.id} href={`#team-${team.abbreviation.toLowerCase()}`}>{team.name} <b>#{team.rank}</b></a>
          )}</nav>
        </details>}
      </header>
      {post?.ready?<><Movers teams={post.teams}/>
        <div className="weekly-team-stories">{post.teams.map(team=><section className="weekly-team-story" id={`team-${team.abbreviation.toLowerCase()}`} key={team.id}><div className="weekly-team-heading"><span className="weekly-rank">{team.rank}</span><div><h2>{team.name}</h2><p>{team.record} · {team.movement===null?"Movement tracking starts next edition":team.movement>0?`↑ Up ${team.movement} from last edition`:team.movement<0?`↓ Down ${Math.abs(team.movement)} from last edition`:"Same spot as last edition"}</p></div></div><p className="weekly-team-take">{team.story}</p>{team.next&&<p className="weekly-next"><strong>Next up: {team.next.opponent}.</strong> {team.next.label}.</p>}
          <details className="weekly-team-stats"><summary>Open the numbers <span>Index {team.score.toFixed(1)}</span></summary><dl>{team.stats.map(stat=><div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}</dl>{team.recent?.length&&<p><strong>Recent results:</strong> {team.recent.join(" · ")}</p>}{team.next&&<p><strong>Matchup context:</strong> {team.next.reason}</p>}</details>
        </section>)}</div>
      </>:<section className="weekly-takeaways"><h2>Building the sample</h2><p>The league snapshot is available separately. Rankings wait for regular-season results so that early impressions do not masquerade as a full-season picture.</p></section>}
      {post&&<details className="weekly-method"><summary>How Jay’s rankings work</summary><p>{post.methodology}</p><p>Commentary is generated from the published statistical snapshot. No preseason or postseason games are included. Movement compares published weekly editions, not hourly standings.</p></details>}
      <footer className="weekly-signoff"><p>Jay’s view of the numbers. Official standings, MVPs, and team stats live in League Snapshot.</p><a href={`${base}/${league}/`}>Explore {`the ${upper} snapshot`} →</a></footer>
    </article>
  </main>;
}
