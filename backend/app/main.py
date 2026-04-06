from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine

# Import all models so metadata is populated before create_all
import app.models  # noqa: F401

from app.routers import auth, cards, rules, limits, transactions, settings, agent


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield


app = FastAPI(title="OpenWallet API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(cards.router)
app.include_router(rules.router)
app.include_router(limits.router)
app.include_router(transactions.router)
app.include_router(settings.router)
app.include_router(agent.router)


@app.get("/health")
async def health():
    return {"status": "ok"}
