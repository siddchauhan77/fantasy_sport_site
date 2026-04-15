from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import mlb, nba

app = FastAPI(title="Fantasy Sports API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(mlb.router, prefix="/api/mlb", tags=["MLB"])
app.include_router(nba.router, prefix="/api/nba", tags=["NBA"])


@app.get("/health")
def health():
    return {"status": "ok"}
