"use client";

import { useState, useEffect } from "react";
import { Player, fetchRankings } from "@/lib/api";
import TierBoard from "@/components/TierBoard";
import PositionFilter from "@/components/PositionFilter";
import ScoringModal, { Weights } from "@/components/ScoringModal";

// ─── Per-sport config ─────────────────────────────────────────────────────────

const POSITIONS: Record<"mlb" | "nba", string[]> = {
  mlb: ["SP", "RP", "C", "1B", "2B", "3B", "SS", "OF"],
  nba: ["PG", "SG", "SF", "PF", "C"],
};

function getStatKeys(sport: "mlb" | "nba", position: string): string[] {
  if (sport === "mlb") {
    if (position === "SP") return ["era", "wins", "strikeouts", "whip", "inningsPitched"];
    if (position === "RP") return ["era", "saves", "holds", "strikeouts", "whip"];
    return ["battingAverage", "homeRuns", "rbi", "runs", "stolenBases"];
  }
  // NBA
  if (["PF", "C"].includes(position)) {
    return ["points", "assists", "rebounds", "steals", "blocks", "fieldGoalPct"];
  }
  return ["points", "assists", "rebounds", "steals", "blocks", "threePointersMade", "fieldGoalPct"];
}

function getDefaultWeights(sport: "mlb" | "nba", position: string): Weights {
  if (sport === "mlb") {
    if (position === "SP") {
      return { era: -1.5, wins: 1.0, strikeouts: 1.2, whip: -1.2, inningsPitched: 0.5 };
    }
    if (position === "RP") {
      return { era: -1.0, saves: 2.0, holds: 1.5, strikeouts: 0.8, whip: -1.0 };
    }
    return { battingAverage: 1.5, homeRuns: 1.2, rbi: 1.0, runs: 0.8, stolenBases: 0.8 };
  }
  if (position === "PG") {
    return { points: 1.0, assists: 1.5, rebounds: 0.8, steals: 1.2, blocks: 0.8, threePointersMade: 1.0, fieldGoalPct: 0.5 };
  }
  if (position === "SG") {
    return { points: 1.5, assists: 0.8, rebounds: 0.8, steals: 1.0, blocks: 0.8, threePointersMade: 1.2, fieldGoalPct: 0.5 };
  }
  if (position === "SF") {
    return { points: 1.2, assists: 0.8, rebounds: 1.0, steals: 1.0, blocks: 0.8, threePointersMade: 1.0, fieldGoalPct: 0.5 };
  }
  if (position === "PF") {
    return { points: 1.2, assists: 0.5, rebounds: 1.5, steals: 0.8, blocks: 1.0, fieldGoalPct: 0.5 };
  }
  // C (NBA)
  return { points: 1.0, assists: 0.5, rebounds: 1.8, steals: 0.5, blocks: 1.5, fieldGoalPct: 0.8 };
}

// ─── Client-side re-rank ──────────────────────────────────────────────────────

function rerankPlayers(players: Player[], weights: Weights): Player[] {
  if (players.length === 0) return players;

  const statKeys = Object.keys(weights);

  // Min-max normalize each stat across all players
  const minMax: Record<string, { min: number; max: number }> = {};
  for (const key of statKeys) {
    const vals = players.map((p) => p.stats[key] ?? 0);
    minMax[key] = { min: Math.min(...vals), max: Math.max(...vals) };
  }

  const scored = players.map((p) => {
    let score = 0;
    for (const key of statKeys) {
      const { min, max } = minMax[key];
      const range = max - min;
      const normalized = range === 0 ? 0.5 : ((p.stats[key] ?? 0) - min) / range;
      score += normalized * weights[key];
    }
    return { ...p, fantasy_score: score };
  });

  scored.sort((a, b) => b.fantasy_score - a.fantasy_score);

  const n = scored.length;
  const tierSize = Math.ceil(n / 5);
  return scored.map((p, i) => ({
    ...p,
    rank: i + 1,
    tier: Math.min(5, Math.floor(i / tierSize) + 1),
  }));
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  sport: "mlb" | "nba";
  initialPosition: string;
}

export default function RankingBoard({ sport, initialPosition }: Props) {
  const [position, setPosition] = useState(initialPosition);
  const [rawPlayers, setRawPlayers] = useState<Player[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [weights, setWeights] = useState<Weights>(() =>
    getDefaultWeights(sport, initialPosition)
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch fresh data whenever position changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const nextWeights = getDefaultWeights(sport, position);
    setWeights(nextWeights);

    fetchRankings(sport, position)
      .then((data) => {
        if (cancelled) return;
        setRawPlayers(data);
        setPlayers(rerankPlayers(data, nextWeights));
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load rankings");
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, [sport, position]);

  const handlePositionChange = (pos: string) => setPosition(pos);

  const handleWeightsApply = (newWeights: Weights) => {
    setWeights(newWeights);
    setPlayers(rerankPlayers(rawPlayers, newWeights));
    try {
      localStorage.setItem(
        `fantasyedge-weights-${sport}-${position}`,
        JSON.stringify(newWeights)
      );
    } catch {
      // localStorage unavailable — silently skip
    }
  };

  const statKeys = getStatKeys(sport, position);
  const defaultWeights = getDefaultWeights(sport, position);
  const positions = POSITIONS[sport];
  const sportLabel = sport === "mlb" ? "MLB" : "NBA";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">
          {sportLabel} Fantasy Rankings
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Tier-based expert consensus rankings &middot; Customizable scoring weights
        </p>
      </div>

      {/* Controls row */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <PositionFilter
          positions={positions}
          active={position}
          onChange={handlePositionChange}
        />
        <div className="ml-auto">
          {/* Re-mount ScoringModal when position changes so sliders reset */}
          <ScoringModal
            key={`${sport}-${position}`}
            defaultWeights={defaultWeights}
            onApply={handleWeightsApply}
          />
        </div>
      </div>

      {/* Main content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 text-gray-500">
          <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full mb-4" />
          <p className="text-sm">Loading {position} rankings…</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-24 text-red-400">
          <span className="text-4xl mb-4">⚠</span>
          <p className="text-sm">{error}</p>
          <button
            onClick={() => setPosition(position)} // trigger re-fetch
            className="mt-4 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded text-sm"
          >
            Retry
          </button>
        </div>
      ) : (
        <TierBoard players={players} statKeys={statKeys} />
      )}
    </div>
  );
}
