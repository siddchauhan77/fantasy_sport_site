const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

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
  const res = await fetch(
    `${API_URL}/api/${sport}/rankings?position=${position}`,
    { next: { revalidate: 300 } } // cache for 5 min
  );
  if (!res.ok) throw new Error(`Failed to fetch ${sport} ${position} rankings`);
  return res.json();
}

export async function fetchPositions(
  sport: "mlb" | "nba"
): Promise<string[]> {
  const res = await fetch(`${API_URL}/api/${sport}/positions`);
  if (!res.ok) return sport === "mlb"
    ? ["SP", "RP", "C", "1B", "2B", "3B", "SS", "OF"]
    : ["PG", "SG", "SF", "PF", "C"];
  const data = await res.json();
  return data.positions;
}
