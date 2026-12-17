type TeamRate = { name: string; games: number; scored: number };

export function ScoringPace({ teams, unit }: { teams: TeamRate[]; unit: "points" | "goals" | "runs" }) {
  const played = teams.filter(t => t.games > 0);
  if (!played.length) return null;
  const rate = (t: TeamRate) => t.scored / t.games;
  const best = played.reduce((a,b) => rate(a) >= rate(b) ? a : b);
  // Count each team-game once so that clubs with fewer games don't skew the comparison.
  const average = played.reduce((sum,t) => sum + t.scored, 0) / played.reduce((sum,t) => sum + t.games, 0);
  const digits = unit === "points" ? 1 : 2;
  const tied = played.filter(t => rate(t) === rate(best)).length > 1;
  return <p className="scoring-pace">
    {tied ? "The scoring leaders are tied" : `The ${best.name} lead`} at <strong>{rate(best).toFixed(digits)} {unit} per game</strong>. The league average is <strong>{average.toFixed(digits)}</strong>.
  </p>;
}
