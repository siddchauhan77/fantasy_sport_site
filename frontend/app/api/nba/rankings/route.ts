import { NextRequest, NextResponse } from "next/server";
import { rankAndTier, makeRng, extractStats, RawPlayer } from "@/lib/rankings";

export const revalidate = 300; // ISR: cache responses for 5 minutes on Vercel

// ─── Config ───────────────────────────────────────────────────────────────────

const NBA_POSITIONS = ["PG", "SG", "SF", "PF", "C"];

const STAT_KEYS: Record<string, string[]> = {
  PG: ["points", "assists", "rebounds", "steals", "blocks", "threePointersMade"],
  SG: ["points", "assists", "rebounds", "steals", "blocks", "threePointersMade"],
  SF: ["points", "assists", "rebounds", "steals", "blocks", "threePointersMade"],
  PF: ["points", "rebounds", "assists", "steals", "blocks"],
  C:  ["points", "rebounds", "assists", "blocks", "fieldGoalPct"],
};

const WEIGHTS: Record<string, Record<string, number>> = {
  PG: { points: 1.0, assists: 1.5, rebounds: 0.8, steals: 1.2, blocks: 0.6, threePointersMade: 1.0 },
  SG: { points: 1.2, assists: 1.0, rebounds: 0.8, steals: 1.0, blocks: 0.6, threePointersMade: 1.2 },
  SF: { points: 1.2, assists: 0.8, rebounds: 1.0, steals: 1.0, blocks: 0.8, threePointersMade: 1.0 },
  PF: { points: 1.0, rebounds: 1.2, assists: 0.8, steals: 0.8, blocks: 1.0 },
  C:  { points: 1.0, rebounds: 1.5, assists: 0.6, blocks: 1.2, fieldGoalPct: 1.0 },
};

// ─── ESPN fetch ───────────────────────────────────────────────────────────────

async function fetchEspnPlayers(position: string): Promise<RawPlayer[]> {
  const keys = STAT_KEYS[position] ?? [];
  try {
    const resp = await fetch(
      "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/athletes?limit=100&active=true",
      { next: { revalidate: 300 } }
    );
    if (!resp.ok) return [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: any = await resp.json();
    const players: RawPlayer[] = [];
    for (const athlete of data?.athletes ?? []) {
      const pos: string = athlete?.position?.abbreviation ?? "";
      if (pos !== position) continue;
      players.push({
        id: String(athlete.id ?? ""),
        name: athlete.fullName ?? "",
        team: athlete.team?.abbreviation ?? "—",
        position: pos,
        stats: extractStats(athlete, keys),
      });
    }
    return players;
  } catch {
    return [];
  }
}

// ─── Mock fallback ────────────────────────────────────────────────────────────

function mockPlayers(position: string): RawPlayer[] {
  const names: Record<string, [string, string][]> = {
    PG: [["Luka Doncic","DAL"],["Ja Morant","MEM"],["Stephen Curry","GSW"],["Trae Young","ATL"],["Tyrese Haliburton","IND"],["Chris Paul","PHX"],["Darius Garland","CLE"],["LaMelo Ball","CHA"],["De'Aaron Fox","SAC"],["Fred VanVleet","HOU"]],
    SG: [["Devin Booker","PHX"],["Donovan Mitchell","CLE"],["Jaylen Brown","BOS"],["Bradley Beal","PHX"],["Zach LaVine","CHI"],["Tyler Herro","MIA"],["Anthony Edwards","MIN"],["Desmond Bane","MEM"],["Klay Thompson","GSW"],["Jordan Poole","GSW"]],
    SF: [["LeBron James","LAL"],["Kevin Durant","PHX"],["Jayson Tatum","BOS"],["Paul George","LAC"],["Kawhi Leonard","LAC"],["Jimmy Butler","MIA"],["Pascal Siakam","TOR"],["Brandon Ingram","NOP"],["OG Anunoby","TOR"],["Mikal Bridges","PHX"]],
    PF: [["Giannis Antetokounmpo","MIL"],["Julius Randle","NYK"],["DeMar DeRozan","CHI"],["Draymond Green","GSW"],["Lauri Markkanen","UTA"],["Jaren Jackson Jr.","MEM"],["Zion Williamson","NOP"],["John Collins","UTA"],["Miles Bridges","CHA"],["Evan Mobley","CLE"]],
    C:  [["Nikola Jokic","DEN"],["Joel Embiid","PHI"],["Bam Adebayo","MIA"],["Karl-Anthony Towns","MIN"],["Rudy Gobert","MIN"],["Domantas Sabonis","SAC"],["Jarrett Allen","CLE"],["Brook Lopez","MIL"],["Alperen Sengun","HOU"],["Walker Kessler","UTA"]],
  };

  const rng = makeRng(42);

  return (names[position] ?? []).map(([name, team], i) => ({
    id: String(i + 1),
    name,
    team,
    position,
    stats: {
      points: rng.float(10, 32, 1),
      assists: rng.float(1.5, 10, 1),
      rebounds: rng.float(3, 14, 1),
      steals: rng.float(0.5, 2.5, 1),
      blocks: rng.float(0.2, 3.0, 1),
      threePointersMade: rng.float(0.5, 4.5, 1),
      fieldGoalPct: rng.float(0.42, 0.65, 3),
    },
  }));
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  const position = (request.nextUrl.searchParams.get("position") ?? "PG").toUpperCase();

  if (!NBA_POSITIONS.includes(position)) {
    return NextResponse.json(
      { error: `Invalid position. Must be one of: ${NBA_POSITIONS.join(", ")}` },
      { status: 400 }
    );
  }

  let players = await fetchEspnPlayers(position);
  if (players.length === 0) players = mockPlayers(position);

  return NextResponse.json(rankAndTier(players, WEIGHTS[position] ?? {}));
}
