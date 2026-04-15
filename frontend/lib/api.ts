export interface Player {
  id: string;
  name: string;
  team: string;
  position: string;
  rank: number;
  tier: number;
  fantasy_score: number;
  adp: number;
  stats: Record<string, number>;
}

export async function fetchRankings(
  sport: "mlb" | "nba",
  position: string
): Promise<Player[]> {
  const res = await fetch(`/api/${sport}/rankings?position=${position}`);
  if (!res.ok) throw new Error(`Failed to fetch ${sport} ${position} rankings`);
  return res.json();
}
