import type { RankingLeague } from "@/lib/weekly-rankings";

// Small printed emblems shared by the home boards and league mastheads.
export function SportMark({league}:{league:RankingLeague}) {
  return <svg className="sport-mark" aria-hidden="true" viewBox="0 0 64 64" fill="none"
    stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    {league==="nfl" && <g transform="rotate(-38 32 32)">
      <path fill="currentColor" d="M3 32Q10 13 32 13T61 32Q54 51 32 51T3 32Z"/>
      <path stroke="var(--paper)" d="M15 22Q19 32 15 42M49 22Q45 32 49 42M22 32H42M26 28V36M32 28V36M38 28V36"/>
    </g>}
    {league==="nba" && <g transform="rotate(-24 32 32)">
      <circle cx="32" cy="32" r="26" fill="currentColor"/>
      <path stroke="var(--paper)" d="M32 6V58M6 32H58M14 13Q33 32 14 51M50 13Q31 32 50 51"/>
    </g>}
    {league==="mlb" && <g transform="rotate(32 32 32)">
      <circle cx="32" cy="32" r="26" fill="var(--paper)"/>
      <path d="M15 13Q34 32 15 51M49 13Q30 32 49 51"/>
      <path strokeWidth="2" d="M16 22L22 19M20 29L27 28M20 35L27 36M16 42L22 45M48 22L42 19M44 29L37 28M44 35L37 36M48 42L42 45"/>
    </g>}
    {league==="nhl" && <g>
      <path d="M5 24H20M10 16H28M4 32H11"/>
      <g transform="rotate(-20 36 36)">
        <path fill="currentColor" d="M13 31V45A23 9 0 0 0 59 45V31Z"/>
        <ellipse cx="36" cy="31" rx="23" ry="9" fill="var(--paper)"/>
        <ellipse cx="36" cy="31" rx="15" ry="4" fill="currentColor"/>
      </g>
    </g>}
  </svg>;
}
