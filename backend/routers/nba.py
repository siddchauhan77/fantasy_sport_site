"""NBA rankings API endpoints."""

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from services.espn import fetch_nba_players
from services.rankings import rank_and_tier

router = APIRouter()

NBA_POSITIONS = ["PG", "SG", "SF", "PF", "C"]


class Player(BaseModel):
    id: str
    name: str
    team: str
    position: str
    rank: int
    tier: int
    fantasy_score: float
    adp: float
    stats: dict[str, float]


@router.get("/rankings", response_model=list[Player])
async def nba_rankings(
    position: str = Query(..., description="NBA position: PG, SG, SF, PF, C"),
):
    position = position.upper()
    if position not in NBA_POSITIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid position '{position}'. Must be one of: {', '.join(NBA_POSITIONS)}",
        )

    try:
        players = await fetch_nba_players(position)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"ESPN API error: {exc}") from exc

    if not players:
        players = _mock_nba_players(position)

    ranked = rank_and_tier(players, position, sport="nba")
    return ranked


@router.get("/positions")
def nba_positions():
    return {"positions": NBA_POSITIONS}


def _mock_nba_players(position: str) -> list[dict]:
    """Fallback mock data when ESPN API returns nothing."""
    names = {
        "PG": [("Luka Doncic", "DAL"), ("Ja Morant", "MEM"), ("Stephen Curry", "GSW"),
               ("Trae Young", "ATL"), ("Tyrese Haliburton", "IND"), ("Chris Paul", "PHX"),
               ("Darius Garland", "CLE"), ("LaMelo Ball", "CHA"), ("De'Aaron Fox", "SAC"),
               ("Fred VanVleet", "HOU")],
        "SG": [("Devin Booker", "PHX"), ("Donovan Mitchell", "CLE"), ("Jaylen Brown", "BOS"),
               ("Bradley Beal", "PHX"), ("Zach LaVine", "CHI"), ("Tyler Herro", "MIA"),
               ("Anthony Edwards", "MIN"), ("Desmond Bane", "MEM"), ("Klay Thompson", "GSW"),
               ("Jordan Poole", "GSW")],
        "SF": [("LeBron James", "LAL"), ("Kevin Durant", "PHX"), ("Jayson Tatum", "BOS"),
               ("Paul George", "LAC"), ("Kawhi Leonard", "LAC"), ("Jimmy Butler", "MIA"),
               ("Pascal Siakam", "TOR"), ("Brandon Ingram", "NOP"), ("OG Anunoby", "TOR"),
               ("Mikal Bridges", "PHX")],
        "PF": [("Giannis Antetokounmpo", "MIL"), ("Julius Randle", "NYK"), ("DeMar DeRozan", "CHI"),
               ("Draymond Green", "GSW"), ("Lauri Markkanen", "UTA"), ("Jaren Jackson Jr.", "MEM"),
               ("Zion Williamson", "NOP"), ("John Collins", "UTA"), ("Miles Bridges", "CHA"),
               ("Evan Mobley", "CLE")],
        "C":  [("Nikola Jokic", "DEN"), ("Joel Embiid", "PHI"), ("Bam Adebayo", "MIA"),
               ("Karl-Anthony Towns", "MIN"), ("Rudy Gobert", "MIN"), ("Domantas Sabonis", "SAC"),
               ("Jarrett Allen", "CLE"), ("Brook Lopez", "MIL"), ("Alperen Sengun", "HOU"),
               ("Walker Kessler", "UTA")],
    }
    import random
    random.seed(42)
    player_list = names.get(position, [("Player", "TBD")] * 10)
    result = []
    for i, (name, team) in enumerate(player_list):
        stats = {
            "points": round(random.uniform(10, 32), 1),
            "assists": round(random.uniform(1.5, 10), 1),
            "rebounds": round(random.uniform(3, 14), 1),
            "steals": round(random.uniform(0.5, 2.5), 1),
            "blocks": round(random.uniform(0.2, 3.0), 1),
            "threePointersMade": round(random.uniform(0.5, 4.5), 1),
            "fieldGoalPct": round(random.uniform(0.42, 0.65), 3),
        }
        result.append({
            "id": str(i + 1),
            "name": name,
            "team": team,
            "position": position,
            "stats": stats,
        })
    return result
