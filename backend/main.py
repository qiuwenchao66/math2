from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from database import Base, engine
from routers import nodes, edges, graph, tree, search


# ─── Lifespan ────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables, auto-seed if empty
    Base.metadata.create_all(bind=engine)
    from database import SessionLocal
    from models import Node as NodeModel
    db = SessionLocal()
    try:
        count = db.query(NodeModel).count()
        if count == 0:
            from seed.seed import run_seed
            run_seed()
            print("[OK] Database seeded with Math II knowledge points.")
        else:
            print(f"[OK] Database already has {count} nodes, skipping seed.")
    finally:
        db.close()
    yield
    # Shutdown (nothing to clean up)


# ─── App init ────────────────────────────────────────────────────────────────

app = FastAPI(
    title="数学二知识图谱 API",
    version="1.0.0",
    description="考研数学二知识点图谱后端接口",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Routes ──────────────────────────────────────────────────────────────────

app.include_router(nodes.router)
app.include_router(edges.router)
app.include_router(graph.router)
app.include_router(tree.router)
app.include_router(search.router)


# ─── Admin ───────────────────────────────────────────────────────────────────

@app.post("/api/admin/seed", tags=["admin"])
def admin_seed():
    """Wipe all data and re-seed from seed_data.json. Dev use only."""
    from seed.seed import run_seed
    run_seed()
    return {"status": "ok", "message": "Database re-seeded successfully"}


@app.get("/", tags=["root"])
def root():
    return {"message": "Math II Knowledge Graph API is running", "docs": "/docs"}
