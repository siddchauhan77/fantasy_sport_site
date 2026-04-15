"""Tier computation: score players by weighted stats, bucket into tiers."""

from typing import Any


# Default stat weights per position (MLB)
MLB_DEFAULT_WEIGHTS: dict[str, dict[str, float]] = {
    "SP": {"era": -1.5, "wins": 1.0, "strikeouts": 1.2, "whip": -1.2, "inningsPitched": 0.8},
    "RP": {"era": -1.5, "saves": 1.5, "strikeouts": 1.0, "whip": -1.2, "holds": 0.8},
    "C":  {"battingAverage": 1.0, "homeRuns": 1.2, "rbi": 1.0, "runs": 0.8, "stolenBases": 0.6},
    "1B": {"battingAverage": 1.0, "homeRuns": 1.2, "rbi": 1.2, "runs": 0.8, "stolenBases": 0.5},
    "2B": {"battingAverage": 1.0, "homeRuns": 1.0, "rbi": 1.0, "runs": 1.0, "stolenBases": 0.8},
    "3B": {"battingAverage": 1.0, "homeRuns": 1.2, "rbi": 1.2, "runs": 0.8, "stolenBases": 0.5},
    "SS": {"battingAverage": 1.0, "homeRuns": 1.0, "rbi": 1.0, "runs": 1.0, "stolenBases": 0.8},
    "OF": {"battingAverage": 1.0, "homeRuns": 1.2, "rbi": 1.0, "runs": 1.0, "stolenBases": 0.8},
}

# Default stat weights per position (NBA)
NBA_DEFAULT_WEIGHTS: dict[str, dict[str, float]] = {
    "PG": {"points": 1.0, "assists": 1.5, "rebounds": 0.8, "steals": 1.2, "blocks": 0.6, "threePointersMade": 1.0},
    "SG": {"points": 1.2, "assists": 1.0, "rebounds": 0.8, "steals": 1.0, "blocks": 0.6, "threePointersMade": 1.2},
    "SF": {"points": 1.2, "assists": 0.8, "rebounds": 1.0, "steals": 1.0, "blocks": 0.8, "threePointersMade": 1.0},
    "PF": {"points": 1.0, "rebounds": 1.2, "assists": 0.8, "steals": 0.8, "blocks": 1.0},
    "C":  {"points": 1.0, "rebounds": 1.5, "assists": 0.6, "blocks": 1.2, "fieldGoalPct": 1.0},
}

# How many tiers to create
TIER_COUNT = 5


def rank_and_tier(
    players: list[dict[str, Any]],
    position: str,
    sport: str,
    custom_weights: dict[str, float] | None = None,
) -> list[dict[str, Any]]:
    """
    Score each player using weighted stats, sort descending, assign tiers.
    Returns list of player dicts with added: rank, tier, fantasy_score, adp.
    """
    if not players:
        return []

    weight_map = (
        MLB_DEFAULT_WEIGHTS if sport == "mlb" else NBA_DEFAULT_WEIGHTS
    )
    weights = custom_weights or weight_map.get(position, {})

    # Normalise each stat across players to 0–1, then apply weights
    stat_keys = list(weights.keys())
    stat_cols: dict[str, list[float]] = {k: [] for k in stat_keys}

    for p in players:
        for k in stat_keys:
            stat_cols[k].append(p["stats"].get(k, 0.0))

    # Min-max normalisation per stat
    normed: dict[str, list[float]] = {}
    for k in stat_keys:
        vals = stat_cols[k]
        mn, mx = min(vals), max(vals)
        rng = mx - mn if mx != mn else 1.0
        normed[k] = [(v - mn) / rng for v in vals]

    # Compute score
    scored: list[tuple[float, dict]] = []
    for idx, player in enumerate(players):
        score = sum(normed[k][idx] * weights[k] for k in stat_keys)
        scored.append((score, player))

    scored.sort(key=lambda x: x[0], reverse=True)

    total = len(scored)
    per_tier = max(1, total // TIER_COUNT)
    results = []

    for rank, (score, player) in enumerate(scored, start=1):
        tier = min(TIER_COUNT, (rank - 1) // per_tier + 1)
        results.append({
            **player,
            "rank": rank,
            "tier": tier,
            "fantasy_score": round(score, 3),
            # Simulated ADP — in a real app this comes from an external source
            "adp": round(rank * 1.1 + (tier - 1) * 2, 1),
        })

    return results
