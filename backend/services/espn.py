"""ESPN unofficial API client for player data."""

import httpx
from typing import Any

ESPN_BASE = "https://site.api.espn.com/apis/site/v2/sports"

MLB_STAT_KEYS = {
    "SP": ["era", "wins", "strikeouts", "whip", "inningsPitched"],
    "RP": ["era", "saves", "strikeouts", "whip", "holds"],
    "C":  ["battingAverage", "homeRuns", "rbi", "runs", "stolenBases"],
    "1B": ["battingAverage", "homeRuns", "rbi", "runs", "stolenBases"],
    "2B": ["battingAverage", "homeRuns", "rbi", "runs", "stolenBases"],
    "3B": ["battingAverage", "homeRuns", "rbi", "runs", "stolenBases"],
    "SS": ["battingAverage", "homeRuns", "rbi", "runs", "stolenBases"],
    "OF": ["battingAverage", "homeRuns", "rbi", "runs", "stolenBases"],
}

NBA_STAT_KEYS = {
    "PG": ["points", "assists", "rebounds", "steals", "blocks", "threePointersMade"],
    "SG": ["points", "assists", "rebounds", "steals", "blocks", "threePointersMade"],
    "SF": ["points", "assists", "rebounds", "steals", "blocks", "threePointersMade"],
    "PF": ["points", "rebounds", "assists", "steals", "blocks"],
    "C":  ["points", "rebounds", "assists", "blocks", "fieldGoalPct"],
}


async def fetch_mlb_players(position: str) -> list[dict[str, Any]]:
    """Fetch MLB player stats from ESPN and return structured list."""
    url = f"{ESPN_BASE}/baseball/mlb/athletes"
    params = {"limit": 100, "active": True}

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(url, params=params)
        resp.raise_for_status()
        data = resp.json()

    athletes = data.get("athletes", [])
    players = []

    for athlete in athletes:
        pos = athlete.get("position", {}).get("abbreviation", "")
        if not _position_matches(pos, position, sport="mlb"):
            continue

        stats = _extract_stats(athlete, MLB_STAT_KEYS.get(position, []))
        players.append({
            "id": str(athlete.get("id", "")),
            "name": athlete.get("fullName", ""),
            "team": athlete.get("team", {}).get("abbreviation", "—"),
            "position": pos,
            "stats": stats,
        })

    return players


async def fetch_nba_players(position: str) -> list[dict[str, Any]]:
    """Fetch NBA player stats from ESPN and return structured list."""
    url = f"{ESPN_BASE}/basketball/nba/athletes"
    params = {"limit": 100, "active": True}

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(url, params=params)
        resp.raise_for_status()
        data = resp.json()

    athletes = data.get("athletes", [])
    players = []

    for athlete in athletes:
        pos = athlete.get("position", {}).get("abbreviation", "")
        if not _position_matches(pos, position, sport="nba"):
            continue

        stats = _extract_stats(athlete, NBA_STAT_KEYS.get(position, []))
        players.append({
            "id": str(athlete.get("id", "")),
            "name": athlete.get("fullName", ""),
            "team": athlete.get("team", {}).get("abbreviation", "—"),
            "position": pos,
            "stats": stats,
        })

    return players


def _position_matches(player_pos: str, requested: str, sport: str) -> bool:
    if sport == "mlb":
        # OF covers LF, RF, CF
        if requested == "OF":
            return player_pos in ("OF", "LF", "RF", "CF")
        return player_pos == requested
    # NBA: position strings like "PG", "SG", etc.
    return player_pos == requested


def _extract_stats(athlete: dict, keys: list[str]) -> dict[str, float]:
    """Pull stat values from ESPN athlete object."""
    stats: dict[str, float] = {}
    stat_list = athlete.get("statistics", {}).get("splits", {}).get("categories", [])
    for category in stat_list:
        for stat in category.get("stats", []):
            name = stat.get("name", "")
            if name in keys:
                try:
                    stats[name] = float(stat.get("value", 0))
                except (TypeError, ValueError):
                    stats[name] = 0.0
    # Fill missing keys with 0
    for k in keys:
        stats.setdefault(k, 0.0)
    return stats
