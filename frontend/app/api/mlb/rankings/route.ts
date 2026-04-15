import { NextRequest, NextResponse } from "next/server";
import { rankAndTier, makeRng, extractStats, RawPlayer } from "@/lib/rankings";

export const revalidate = 300; // ISR: cache responses for 5 minutes on Vercel

// ─── Config ───────────────────────────────────────────────────────────────────

const MLB_POSITIONS = ["SP", "RP", "C", "1B", "2B", "3B", "SS", "OF"];

const STAT_KEYS: Record<string, string[]> = {
  SP:  ["era", "wins", "strikeouts", "whip", "inningsPitched"],
  RP:  ["era", "saves", "strikeouts", "whip", "holds"],
  C:   ["battingAverage", "homeRuns", "rbi", "runs", "stolenBases"],
  "1B":["battingAverage", "homeRuns", "rbi", "runs", "stolenBases"],
  "2B":["battingAverage", "homeRuns", "rbi", "runs", "stolenBases"],
  "3B":["battingAverage", "homeRuns", "rbi", "runs", "stolenBases"],
  SS:  ["battingAverage", "homeRuns", "rbi", "runs", "stolenBases"],
  OF:  ["battingAverage", "homeRuns", "rbi", "runs", "stolenBases"],
};

const WEIGHTS: Record<string, Record<string, number>> = {
  SP:  { era: -1.5, wins: 1.0, strikeouts: 1.2, whip: -1.2, inningsPitched: 0.8 },
  RP:  { era: -1.5, saves: 1.5, strikeouts: 1.0, whip: -1.2, holds: 0.8 },
  C:   { battingAverage: 1.0, homeRuns: 1.2, rbi: 1.0, runs: 0.8, stolenBases: 0.6 },
  "1B":{ battingAverage: 1.0, homeRuns: 1.2, rbi: 1.2, runs: 0.8, stolenBases: 0.5 },
  "2B":{ battingAverage: 1.0, homeRuns: 1.0, rbi: 1.0, runs: 1.0, stolenBases: 0.8 },
  "3B":{ battingAverage: 1.0, homeRuns: 1.2, rbi: 1.2, runs: 0.8, stolenBases: 0.5 },
  SS:  { battingAverage: 1.0, homeRuns: 1.0, rbi: 1.0, runs: 1.0, stolenBases: 0.8 },
  OF:  { battingAverage: 1.0, homeRuns: 1.2, rbi: 1.0, runs: 1.0, stolenBases: 0.8 },
};

// ─── ESPN fetch ───────────────────────────────────────────────────────────────

function positionMatches(playerPos: string, requested: string): boolean {
  if (requested === "OF") return ["OF", "LF", "RF", "CF"].includes(playerPos);
  return playerPos === requested;
}

async function fetchEspnPlayers(position: string): Promise<RawPlayer[]> {
  const keys = STAT_KEYS[position] ?? [];
  try {
    const resp = await fetch(
      "https://site.api.espn.com/apis/site/v2/sports/baseball/mlb/athletes?limit=100&active=true",
      { next: { revalidate: 300 } }
    );
    if (!resp.ok) return [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: any = await resp.json();
    const players: RawPlayer[] = [];
    for (const athlete of data?.athletes ?? []) {
      const pos: string = athlete?.position?.abbreviation ?? "";
      if (!positionMatches(pos, position)) continue;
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
    SP:  [["Gerrit Cole","NYY"],["Max Scherzer","TEX"],["Shane Bieber","CLE"],["Freddie Peralta","MIL"],["Dylan Cease","CHW"],["Corbin Burnes","BAL"],["Justin Verlander","HOU"],["Zack Wheeler","PHI"],["Kevin Gausman","TOR"],["Sandy Alcantara","MIA"]],
    RP:  [["Josh Hader","HOU"],["Emmanuel Clase","CLE"],["Ryan Pressly","HOU"],["Devin Williams","MIL"],["Liam Hendriks","CWS"],["Clay Holmes","NYY"],["Jorge Lopez","MIN"],["Alex Colome","MIN"],["Craig Kimbrel","PHI"],["Kenley Jansen","BOS"]],
    C:   [["J.T. Realmuto","PHI"],["Will Smith","LAD"],["Alejandro Kirk","TOR"],["Sean Murphy","OAK"],["Willson Contreras","CHC"],["Gabriel Moreno","ARI"],["Cal Raleigh","SEA"],["Patrick Bailey","SF"],["Jonah Heim","TEX"],["Bo Naylor","CLE"]],
    "1B":[["Freddie Freeman","LAD"],["Paul Goldschmidt","STL"],["Pete Alonso","NYM"],["Vladimir Guerrero Jr.","TOR"],["Matt Olson","ATL"],["Spencer Torkelson","DET"],["Christian Walker","ARI"],["Josh Bell","CLE"],["Nathaniel Lowe","TEX"],["Anthony Rizzo","NYY"]],
    "2B":[["Marcus Semien","TEX"],["Jose Altuve","HOU"],["Jeff McNeil","NYM"],["Gleyber Torres","NYY"],["Andres Gimenez","CLE"],["Ozzie Albies","ATL"],["Brendan Donovan","STL"],["Gavin Lux","LAD"],["Jonathan India","CIN"],["Whit Merrifield","TOR"]],
    "3B":[["Jose Ramirez","CLE"],["Nolan Arenado","STL"],["Austin Riley","ATL"],["Rafael Devers","BOS"],["Manny Machado","SD"],["Alex Bregman","HOU"],["Ryan McMahon","COL"],["Max Muncy","LAD"],["Ke'Bryan Hayes","PIT"],["Josh Jung","TEX"]],
    SS:  [["Trea Turner","PHI"],["Xander Bogaerts","SD"],["Carlos Correa","MIN"],["Corey Seager","TEX"],["Francisco Lindor","NYM"],["Willy Adames","MIL"],["Bo Bichette","TOR"],["Dansby Swanson","CHC"],["Jeremy Pena","HOU"],["Ha-Seong Kim","SD"]],
    OF:  [["Mike Trout","LAA"],["Ronald Acuna Jr.","ATL"],["Mookie Betts","LAD"],["Kyle Tucker","HOU"],["Juan Soto","SD"],["Julio Rodriguez","SEA"],["Yordan Alvarez","HOU"],["Starling Marte","NYM"],["Michael Brantley","HOU"],["Randy Arozarena","TB"]],
  };

  const rng = makeRng(42);
  const isPitcher = ["SP", "RP"].includes(position);

  return (names[position] ?? []).map(([name, team], i) => ({
    id: String(i + 1),
    name,
    team,
    position,
    stats: (isPitcher
      ? {
          era: rng.float(2.0, 5.5, 2),
          wins: rng.int(5, 18),
          strikeouts: rng.int(80, 250),
          whip: rng.float(0.9, 1.5, 2),
          inningsPitched: rng.float(60, 200, 1),
          saves: position === "RP" ? rng.int(0, 40) : 0,
          holds: position === "RP" ? rng.int(0, 20) : 0,
        }
      : {
          battingAverage: rng.float(0.220, 0.320, 3),
          homeRuns: rng.int(5, 40),
          rbi: rng.int(30, 110),
          runs: rng.int(30, 100),
          stolenBases: rng.int(0, 40),
        }) as Record<string, number>,
  }));
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  const position = (request.nextUrl.searchParams.get("position") ?? "SP").toUpperCase();

  if (!MLB_POSITIONS.includes(position)) {
    return NextResponse.json(
      { error: `Invalid position. Must be one of: ${MLB_POSITIONS.join(", ")}` },
      { status: 400 }
    );
  }

  let players = await fetchEspnPlayers(position);
  if (players.length === 0) players = mockPlayers(position);

  return NextResponse.json(rankAndTier(players, WEIGHTS[position] ?? {}));
}
