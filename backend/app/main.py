from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app import models  # noqa: F401  (registers tables)
from app.config import settings
from app.db import Base, SessionLocal, engine
from app.routers import auth, bookings, host, listings, properties


@asynccontextmanager
async def lifespan(_: FastAPI):
    async with engine.begin() as conn:
        # Serialize schema setup so several workers starting at once don't race.
        await conn.execute(text("SELECT pg_advisory_xact_lock(424242)"))
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS btree_gist"))
        await conn.run_sync(Base.metadata.create_all)
    if settings.seed_demo_data:
        from app.seed import seed

        async with SessionLocal() as session:
            await seed(session)
    yield
    await engine.dispose()


app = FastAPI(title="HeartRoams API", version="1.0.0", lifespan=lifespan)

app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (auth.router, listings.router, properties.router, bookings.router, host.router):
    app.include_router(r)

Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")


@app.get("/api/health", tags=["meta"])
async def health():
    return {"status": "ok"}
