export function WeeklyRankingsLink({league,seasonComplete=false}:{league:"nfl"|"nhl"|"mlb"|"nba";seasonComplete?:boolean}) {
  return <aside className="weekly-rankings-link"><div><span>Jay’s weekly column</span><a href={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/${league}/power-rankings/`}>Jay’s {league.toUpperCase()} Power Rankings <span aria-hidden="true">→</span></a></div><small>{seasonComplete ? "Regular season complete" : "New editions Tuesdays · 9 AM ET"}</small></aside>;
}
