from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List

from database import get_db
from models import Node, Tag, Edge
from schemas import NodeCreate, NodeUpdate, NodeOut, NodeSummary, NeighborNode

router = APIRouter(prefix="/api/nodes", tags=["nodes"])


def _build_node_out(node: Node, db: Session) -> NodeOut:
    all_edges = (
        db.query(Edge)
        .filter((Edge.source_id == node.id) | (Edge.target_id == node.id))
        .all()
    )
    neighbor_count = len(all_edges)

    prerequisites: list[NeighborNode] = []
    related_nodes: list[NeighborNode] = []

    for edge in all_edges:
        # prerequisite: source → target, 对当前节点来说 source 是前置
        if edge.relation_type == "prerequisite" and edge.target_id == node.id:
            src = db.get(Node, edge.source_id)
            if src:
                prerequisites.append(NeighborNode(
                    id=src.id, name=src.name, node_type=src.node_type,
                    subject=src.subject, relation="prerequisite"
                ))
        else:
            # 取另一端节点
            other_id = edge.target_id if edge.source_id == node.id else edge.source_id
            other = db.get(Node, other_id)
            if other:
                related_nodes.append(NeighborNode(
                    id=other.id, name=other.name, node_type=other.node_type,
                    subject=other.subject, relation=edge.relation_type
                ))

    return NodeOut(
        **{c.name: getattr(node, c.name) for c in node.__table__.columns},
        tags=node.tags,
        neighbor_count=neighbor_count,
        prerequisites=prerequisites,
        related_nodes=related_nodes,
    )


@router.get("", response_model=List[NodeOut])
def list_nodes(
    subject: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    node_type: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(Node)
    if subject:
        q = q.filter(Node.subject == subject)
    if category:
        q = q.filter(Node.category == category)
    if node_type:
        q = q.filter(Node.node_type == node_type)
    if search:
        like = f"%{search}%"
        q = q.filter(
            Node.name.like(like)
            | Node.description.like(like)
            | Node.formula.like(like)
        )
    nodes = q.order_by(Node.subject, Node.category, Node.id).all()
    return [_build_node_out(n, db) for n in nodes]


@router.get("/{node_id}", response_model=NodeOut)
def get_node(node_id: int, db: Session = Depends(get_db)):
    node = db.get(Node, node_id)
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")
    return _build_node_out(node, db)


@router.post("", response_model=NodeOut, status_code=201)
def create_node(payload: NodeCreate, db: Session = Depends(get_db)):
    node = Node(**payload.model_dump(exclude={"tags"}))
    db.add(node)
    db.flush()
    for t in payload.tags:
        db.add(Tag(node_id=node.id, tag=t))
    db.commit()
    db.refresh(node)
    return _build_node_out(node, db)


@router.put("/{node_id}", response_model=NodeOut)
def update_node(node_id: int, payload: NodeUpdate, db: Session = Depends(get_db)):
    node = db.get(Node, node_id)
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")
    update_data = payload.model_dump(exclude_unset=True, exclude={"tags"})
    for k, v in update_data.items():
        setattr(node, k, v)
    if payload.tags is not None:
        db.query(Tag).filter(Tag.node_id == node_id).delete()
        for t in payload.tags:
            db.add(Tag(node_id=node_id, tag=t))
    db.commit()
    db.refresh(node)
    return _build_node_out(node, db)


@router.delete("/{node_id}", status_code=204)
def delete_node(node_id: int, db: Session = Depends(get_db)):
    node = db.get(Node, node_id)
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")
    db.delete(node)
    db.commit()
