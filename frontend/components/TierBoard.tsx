"use client";

import { Player } from "@/lib/api";

const TIER_COLORS: Record<number, string> = {
  1: "border-yellow-400 bg-yellow-400/10 text-yellow-300",
  2: "border-green-400 bg-green-400/10 text-green-300",
  3: "border-blue-400 bg-blue-400/10 text-blue-300",
  4: "border-purple-400 bg-purple-400/10 text-purple-300",
  5: "border-gray-500 bg-gray-500/10 text-gray-400",
};

const TIER_LABELS: Record<number, string> = {
  1: "Elite",
  2: "Great",
  3: "Good",
  4: "Streamer",
  5: "Deep",
};

interface Props {
  players: Player[];
  statKeys: string[];
}

export default function TierBoard({ players, statKeys }: Props) {
  if (!players.length) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-500">
        <span className="text-5xl mb-4">📋</span>
        <p>No players found. Check your API connection.</p>
      </div>
    );
  }

  // Group by tier
  const tiers: Record<number, Player[]> = {};
  for (const p of players) {
    (tiers[p.tier] ??= []).push(p);
  }

  const formatStat = (key: string, val: number) => {
    if (key === "battingAverage" || key === "fieldGoalPct") return val.toFixed(3);
    if (key === "era" || key === "whip") return val.toFixed(2);
    return val % 1 === 0 ? val.toString() : val.toFixed(1);
  };

  const statLabel = (key: string) =>
    ({
      era: "ERA", whip: "WHIP", wins: "W", strikeouts: "K",
      inningsPitched: "IP", saves: "SV", holds: "HLD",
      battingAverage: "AVG", homeRuns: "HR", rbi: "RBI",
      runs: "R", stolenBases: "SB",
      points: "PTS", assists: "AST", rebounds: "REB",
      steals: "STL", blocks: "BLK", threePointersMade: "3PM",
      fieldGoalPct: "FG%",
    }[key] ?? key.toUpperCase());

  return (
    <div className="space-y-6">
      {Object.keys(tiers)
        .map(Number)
        .sort()
        .map((tier) => {
          const color = TIER_COLORS[tier] ?? TIER_COLORS[5];
          const label = TIER_LABELS[tier] ?? `Tier ${tier}`;
          return (
            <div key={tier} className={`rounded-lg border ${color.split(" ")[0]} overflow-hidden`}>
              {/* Tier header */}
              <div className={`px-4 py-2 border-b ${color.split(" ")[0]} ${color.split(" ")[1]} flex items-center gap-3`}>
                <span className={`text-xs font-bold uppercase tracking-widest ${color.split(" ")[2]}`}>
                  Tier {tier} — {label}
                </span>
                <span className="text-xs text-gray-500">({tiers[tier].length} players)</span>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-gray-500 text-xs uppercase tracking-wide border-b border-gray-800">
                      <th className="text-left px-4 py-2 w-10">#</th>
                      <th className="text-left px-4 py-2">Player</th>
                      <th className="text-left px-4 py-2">Team</th>
                      <th className="text-right px-4 py-2">ADP</th>
                      {statKeys.map((k) => (
                        <th key={k} className="text-right px-3 py-2">
                          {statLabel(k)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tiers[tier].map((player, i) => (
                      <tr
                        key={player.id}
                        className={`border-b border-gray-800/50 hover:bg-gray-800/40 transition-colors ${
                          i % 2 === 0 ? "" : "bg-gray-900/30"
                        }`}
                      >
                        <td className="px-4 py-2.5 text-gray-500 font-mono text-xs">
                          {player.rank}
                        </td>
                        <td className="px-4 py-2.5 text-white font-medium">
                          {player.name}
                        </td>
                        <td className="px-4 py-2.5 text-gray-400 font-mono text-xs">
                          {player.team}
                        </td>
                        <td className="px-4 py-2.5 text-right text-gray-400 font-mono text-xs">
                          {player.adp}
                        </td>
                        {statKeys.map((k) => (
                          <td
                            key={k}
                            className="px-3 py-2.5 text-right font-mono text-xs text-gray-300"
                          >
                            {formatStat(k, player.stats[k] ?? 0)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
    </div>
  );
}
