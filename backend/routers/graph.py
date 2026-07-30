from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from collections import deque

from database import get_db
from models import Node, Edge
from schemas import GraphOut, CyNode, CyEdge

router = APIRouter(prefix="/api/graph", tags=["graph"])

# Node type → Cytoscape shape mapping
NODE_SHAPES = {
    "chapter": "rectangle",
    "concept": "ellipse",
    "theorem": "diamond",
    "formula": "round-rectangle",
    "method": "hexagon",
}

# Subject → color
SUBJECT_COLORS = {
    "高等数学": "#e87c2a",
    "线性代数": "#3b82f6",
}


def _node_to_cy(node: Node) -> CyNode:
    return CyNode(data={
        "id": str(node.id),
        "label": node.name,
        "subject": node.subject,
        "category": node.category,
        "subcategory": node.subcategory or "",
        "node_type": node.node_type,
        "exam_weight": node.exam_weight,
        "difficulty": node.difficulty,
        "color": SUBJECT_COLORS.get(node.subject, "#94a3b8"),
        "shape": NODE_SHAPES.get(node.node_type, "ellipse"),
    })


def _edge_to_cy(edge: Edge) -> CyEdge:
    return CyEdge(data={
        "id": f"e{edge.id}",
        "source": str(edge.source_id),
        "target": str(edge.target_id),
        "relation_type": edge.relation_type,
        "label": edge.description or edge.relation_type,
    })


@router.get("", response_model=GraphOut)
def get_full_graph(db: Session = Depends(get_db)):
    nodes = db.query(Node).all()
    edges = db.query(Edge).all()
    return GraphOut(
        nodes=[_node_to_cy(n) for n in nodes],
        edges=[_edge_to_cy(e) for e in edges],
    )


@router.get("/subject/{subject}", response_model=GraphOut)
def get_subject_graph(subject: str, db: Session = Depends(get_db)):
    nodes = db.query(Node).filter(Node.subject == subject).all()
    node_ids = {n.id for n in nodes}
    edges = db.query(Edge).filter(
        Edge.source_id.in_(node_ids) & Edge.target_id.in_(node_ids)
    ).all()
    return GraphOut(
        nodes=[_node_to_cy(n) for n in nodes],
        edges=[_edge_to_cy(e) for e in edges],
    )


@router.get("/subgraph/{node_id}", response_model=GraphOut)
def get_subgraph(
    node_id: int,
    hops: int = Query(default=2, ge=1, le=4),
    db: Session = Depends(get_db),
):
    """Return the N-hop neighborhood around a node."""
    all_edges = db.query(Edge).all()
    # Build adjacency
    adj: dict[int, set[int]] = {}
    for e in all_edges:
        adj.setdefault(e.source_id, set()).add(e.target_id)
        adj.setdefault(e.target_id, set()).add(e.source_id)

    # BFS
    visited: set[int] = set()
    queue: deque[tuple[int, int]] = deque([(node_id, 0)])
    while queue:
        nid, depth = queue.popleft()
        if nid in visited or depth > hops:
            continue
        visited.add(nid)
        for neighbor in adj.get(nid, []):
            if neighbor not in visited:
                queue.append((neighbor, depth + 1))

    nodes = db.query(Node).filter(Node.id.in_(visited)).all()
    edges = [e for e in all_edges
             if e.source_id in visited and e.target_id in visited]
    return GraphOut(
        nodes=[_node_to_cy(n) for n in nodes],
        edges=[_edge_to_cy(e) for e in edges],
    )
