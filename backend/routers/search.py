from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import Node
from schemas import SearchResult

router = APIRouter(prefix="/api/search", tags=["search"])


@router.get("", response_model=List[SearchResult])
def search(q: str = Query(min_length=1), db: Session = Depends(get_db)):
    like = f"%{q}%"
    results: list[SearchResult] = []
    seen: set[int] = set()

    for field, label in [("name", "name"), ("description", "description"), ("formula", "formula")]:
        col = getattr(Node, field)
        nodes = db.query(Node).filter(col.like(like)).all()
        for n in nodes:
            if n.id not in seen:
                seen.add(n.id)
                results.append(SearchResult(
                    id=n.id,
                    name=n.name,
                    subject=n.subject,
                    category=n.category,
                    node_type=n.node_type,
                    description=n.description,
                    match_field=label,
                ))

    return results
