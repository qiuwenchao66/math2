from sqlalchemy import Column, Integer, Text, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from database import Base


class Node(Base):
    __tablename__ = "nodes"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(Text, nullable=False)
    full_name = Column(Text, nullable=True)
    subject = Column(Text, nullable=False)       # 高等数学 | 线性代数
    category = Column(Text, nullable=False)      # 章节
    subcategory = Column(Text, nullable=True)    # 小节
    node_type = Column(Text, nullable=False)     # chapter|concept|theorem|formula|method
    description = Column(Text, nullable=True)
    formula = Column(Text, nullable=True)        # LaTeX 字符串
    exam_weight = Column(Integer, default=3)     # 1-5 考频
    difficulty = Column(Integer, default=3)      # 1-5 难度
    notes = Column(Text, nullable=True)
    created_at = Column(Text, default=lambda: datetime.now(timezone.utc).isoformat())

    # relationships
    tags = relationship("Tag", back_populates="node", cascade="all, delete-orphan")
    outgoing_edges = relationship("Edge", foreign_keys="Edge.source_id",
                                  back_populates="source", cascade="all, delete-orphan")
    incoming_edges = relationship("Edge", foreign_keys="Edge.target_id",
                                  back_populates="target", cascade="all, delete-orphan")


class Edge(Base):
    __tablename__ = "edges"

    id = Column(Integer, primary_key=True, autoincrement=True)
    source_id = Column(Integer, ForeignKey("nodes.id", ondelete="CASCADE"), nullable=False)
    target_id = Column(Integer, ForeignKey("nodes.id", ondelete="CASCADE"), nullable=False)
    relation_type = Column(Text, nullable=False)  # prerequisite|includes|applies_to|related
    description = Column(Text, nullable=True)

    source = relationship("Node", foreign_keys=[source_id], back_populates="outgoing_edges")
    target = relationship("Node", foreign_keys=[target_id], back_populates="incoming_edges")


class Tag(Base):
    __tablename__ = "tags"

    id = Column(Integer, primary_key=True, autoincrement=True)
    node_id = Column(Integer, ForeignKey("nodes.id", ondelete="CASCADE"), nullable=False)
    tag = Column(Text, nullable=False)

    node = relationship("Node", back_populates="tags")
