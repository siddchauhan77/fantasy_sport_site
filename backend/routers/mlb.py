"""MLB rankings API endpoints."""

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from services.espn import fetch_mlb_players
from services.rankings import rank_and_tier

router = APIRouter()

MLB_POSITIONS = ["SP", "RP", "C", "1B", "2B", "3B", "SS", "OF"]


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
async def mlb_rankings(
    position: str = Query(..., description="MLB position: SP, RP, C, 1B, 2B, 3B, SS, OF"),
):
    position = position.upper()
    if position not in MLB_POSITIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid position '{position}'. Must be one of: {', '.join(MLB_POSITIONS)}",
        )

    try:
        players = await fetch_mlb_players(position)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"ESPN API error: {exc}") from exc

    if not players:
        # Return mock data so the UI is always usable during development
        players = _mock_mlb_players(position)

    ranked = rank_and_tier(players, position, sport="mlb")
    return ranked


@router.get("/positions")
def mlb_positions():
    return {"positions": MLB_POSITIONS}


def _mock_mlb_players(position: str) -> list[dict]:
    """Fallback mock data when ESPN API returns nothing."""
    names = {
        "SP": [("Gerrit Cole", "NYY"), ("Max Scherzer", "TEX"), ("Shane Bieber", "CLE"),
               ("Freddie Peralta", "MIL"), ("Dylan Cease", "CHW"), ("Corbin Burnes", "BAL"),
               ("Justin Verlander", "HOU"), ("Zack Wheeler", "PHI"), ("Kevin Gausman", "TOR"),
               ("Sandy Alcantara", "MIA")],
        "RP": [("Josh Hader", "HOU"), ("Emmanuel Clase", "CLE"), ("Ryan Pressly", "HOU"),
               ("Devin Williams", "MIL"), ("Liam Hendriks", "CWS"), ("Clay Holmes", "NYY"),
               ("Jorge Lopez", "MIN"), ("Alex Colome", "MIN"), ("Craig Kimbrel", "PHI"),
               ("Kenley Jansen", "BOS")],
        "C":  [("J.T. Realmuto", "PHI"), ("Will Smith", "LAD"), ("Alejandro Kirk", "TOR"),
               ("Sean Murphy", "OAK"), ("Willson Contreras", "CHC"), ("Gabriel Moreno", "ARI"),
               ("Cal Raleigh", "SEA"), ("Patrick Bailey", "SF"), ("Jonah Heim", "TEX"),
               ("Bo Naylor", "CLE")],
        "1B": [("Freddie Freeman", "LAD"), ("Paul Goldschmidt", "STL"), ("Pete Alonso", "NYM"),
               ("Vladimir Guerrero Jr.", "TOR"), ("Matt Olson", "ATL"), ("Spencer Torkelson", "DET"),
               ("Christian Walker", "ARI"), ("Josh Bell", "CLE"), ("Nathaniel Lowe", "TEX"),
               ("Anthony Rizzo", "NYY")],
        "2B": [("Marcus Semien", "TEX"), ("Jose Altuve", "HOU"), ("Jeff McNeil", "NYM"),
               ("Gleyber Torres", "NYY"), ("Andres Gimenez", "CLE"), ("Ozzie Albies", "ATL"),
               ("Brendan Donovan", "STL"), ("Gavin Lux", "LAD"), ("Jonathan India", "CIN"),
               ("Whit Merrifield", "TOR")],
        "3B": [("Jose Ramirez", "CLE"), ("Nolan Arenado", "STL"), ("Austin Riley", "ATL"),
               ("Rafael Devers", "BOS"), ("Manny Machado", "SD"), ("Alex Bregman", "HOU"),
               ("Ryan McMahon", "COL"), ("Max Muncy", "LAD"), ("Ke'Bryan Hayes", "PIT"),
               ("Josh Jung", "TEX")],
        "SS": [("Trea Turner", "PHI"), ("Xander Bogaerts", "SD"), ("Carlos Correa", "MIN"),
               ("Corey Seager", "TEX"), ("Francisco Lindor", "NYM"), ("Willy Adames", "MIL"),
               ("Bo Bichette", "TOR"), ("Dansby Swanson", "CHC"), ("Jeremy Pena", "HOU"),
               ("Ha-Seong Kim", "SD")],
        "OF": [("Mike Trout", "LAA"), ("Ronald Acuna Jr.", "ATL"), ("Mookie Betts", "LAD"),
               ("Kyle Tucker", "HOU"), ("Juan Soto", "SD"), ("Julio Rodriguez", "SEA"),
               ("Yordan Alvarez", "HOU"), ("Starling Marte", "NYM"), ("Michael Brantley", "HOU"),
               ("Randy Arozarena", "TB")],
    }
    import random
    random.seed(42)
    player_list = names.get(position, [("Player", "TBD")] * 10)
    result = []
    for i, (name, team) in enumerate(player_list):
        if position in ("SP", "RP"):
            stats = {
                "era": round(random.uniform(2.0, 5.5), 2),
                "wins": random.randint(5, 18),
                "strikeouts": random.randint(80, 250),
                "whip": round(random.uniform(0.9, 1.5), 2),
                "inningsPitched": round(random.uniform(60, 200), 1),
                "saves": random.randint(0, 40) if position == "RP" else 0,
                "holds": random.randint(0, 20) if position == "RP" else 0,
            }
        else:
            stats = {
                "battingAverage": round(random.uniform(0.220, 0.320), 3),
                "homeRuns": random.randint(5, 40),
                "rbi": random.randint(30, 110),
                "runs": random.randint(30, 100),
                "stolenBases": random.randint(0, 40),
            }
        result.append({
            "id": str(i + 1),
            "name": name,
            "team": team,
            "position": position,
            "stats": stats,
        })
    return result
