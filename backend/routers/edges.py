from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List

from database import get_db
from models import Edge, Node
from schemas import EdgeCreate, EdgeOut

router = APIRouter(prefix="/api/edges", tags=["edges"])


@router.get("", response_model=List[EdgeOut])
def list_edges(
    source_id: Optional[int] = Query(None),
    target_id: Optional[int] = Query(None),
    relation_type: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(Edge)
    if source_id:
        q = q.filter(Edge.source_id == source_id)
    if target_id:
        q = q.filter(Edge.target_id == target_id)
    if relation_type:
        q = q.filter(Edge.relation_type == relation_type)
    return q.all()


@router.post("", response_model=EdgeOut, status_code=201)
def create_edge(payload: EdgeCreate, db: Session = Depends(get_db)):
    # validate source and target exist
    if not db.get(Node, payload.source_id):
        raise HTTPException(status_code=404, detail=f"Source node {payload.source_id} not found")
    if not db.get(Node, payload.target_id):
        raise HTTPException(status_code=404, detail=f"Target node {payload.target_id} not found")
    edge = Edge(**payload.model_dump())
    db.add(edge)
    db.commit()
    db.refresh(edge)
    return edge


@router.delete("/{edge_id}", status_code=204)
def delete_edge(edge_id: int, db: Session = Depends(get_db)):
    edge = db.get(Edge, edge_id)
    if not edge:
        raise HTTPException(status_code=404, detail="Edge not found")
    db.delete(edge)
    db.commit()
