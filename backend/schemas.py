from pydantic import BaseModel, Field
from typing import Optional, List


# ─── Tag ────────────────────────────────────────────────────────────────────

class TagOut(BaseModel):
    id: int
    tag: str

    model_config = {"from_attributes": True}


# ─── Node ───────────────────────────────────────────────────────────────────

class NodeBase(BaseModel):
    name: str
    full_name: Optional[str] = None
    subject: str
    category: str
    subcategory: Optional[str] = None
    node_type: str
    description: Optional[str] = None
    formula: Optional[str] = None
    exam_weight: int = Field(default=3, ge=1, le=5)
    difficulty: int = Field(default=3, ge=1, le=5)
    notes: Optional[str] = None


class NodeCreate(NodeBase):
    tags: List[str] = []


class NodeUpdate(BaseModel):
    name: Optional[str] = None
    full_name: Optional[str] = None
    subject: Optional[str] = None
    category: Optional[str] = None
    subcategory: Optional[str] = None
    node_type: Optional[str] = None
    description: Optional[str] = None
    formula: Optional[str] = None
    exam_weight: Optional[int] = Field(default=None, ge=1, le=5)
    difficulty: Optional[int] = Field(default=None, ge=1, le=5)
    notes: Optional[str] = None
    tags: Optional[List[str]] = None


class NeighborNode(BaseModel):
    id: int
    name: str
    node_type: str
    subject: str
    relation: str   # relation_type 标签


class NodeOut(NodeBase):
    id: int
    created_at: Optional[str] = None
    tags: List[TagOut] = []
    neighbor_count: int = 0
    prerequisites: List[NeighborNode] = []
    related_nodes: List[NeighborNode] = []

    model_config = {"from_attributes": True}


class NodeSummary(BaseModel):
    """Lightweight node for tree view and graph edges"""
    id: int
    name: str
    subject: str
    category: str
    subcategory: Optional[str] = None
    node_type: str
    exam_weight: int
    difficulty: int

    model_config = {"from_attributes": True}


# ─── Edge ───────────────────────────────────────────────────────────────────

class EdgeBase(BaseModel):
    source_id: int
    target_id: int
    relation_type: str
    description: Optional[str] = None


class EdgeCreate(EdgeBase):
    pass


class EdgeOut(EdgeBase):
    id: int

    model_config = {"from_attributes": True}


# ─── Graph (Cytoscape.js format) ────────────────────────────────────────────

class CyNode(BaseModel):
    data: dict


class CyEdge(BaseModel):
    data: dict


class GraphOut(BaseModel):
    nodes: List[CyNode]
    edges: List[CyEdge]


# ─── Tree ───────────────────────────────────────────────────────────────────

class TreeNode(BaseModel):
    id: int
    name: str
    node_type: str
    exam_weight: int
    difficulty: int


class TreeSubcategory(BaseModel):
    name: str
    nodes: List[TreeNode]


class TreeCategory(BaseModel):
    name: str
    subcategories: List[TreeSubcategory]
    # nodes without subcategory go here
    nodes: List[TreeNode] = []


class TreeSubject(BaseModel):
    name: str
    categories: List[TreeCategory]


class TreeOut(BaseModel):
    subjects: List[TreeSubject]


# ─── Search ─────────────────────────────────────────────────────────────────

class SearchResult(BaseModel):
    id: int
    name: str
    subject: str
    category: str
    node_type: str
    description: Optional[str] = None
    match_field: str  # which field matched: name|description|formula

    model_config = {"from_attributes": True}
