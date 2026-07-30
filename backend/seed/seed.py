import json
import os
import sys

# 将父目录加入路径，以便导入 models/database
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import SessionLocal, Base, engine
from models import Node, Tag, Edge
from datetime import datetime, timezone


def run_seed():
    seed_file = os.path.join(os.path.dirname(__file__), "seed_data.json")
    with open(seed_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    db = SessionLocal()
    try:
        # 清空现有数据（顺序避免外键约束）
        db.query(Tag).delete()
        db.query(Edge).delete()
        db.query(Node).delete()
        db.commit()

        # 插入节点，建立旧 id → 新 id 映射
        id_map: dict[int, int] = {}
        for n in data["nodes"]:
            tags = n.pop("tags", [])
            old_id = n.pop("id")
            node = Node(**n, created_at=datetime.now(timezone.utc).isoformat())
            db.add(node)
            db.flush()
            id_map[old_id] = node.id
            for t in tags:
                db.add(Tag(node_id=node.id, tag=t))

        db.commit()

        # 插入关系边
        for e in data["edges"]:
            src = id_map.get(e["source_id"])
            tgt = id_map.get(e["target_id"])
            if src is None or tgt is None:
                print(f"⚠️  跳过无效边: {e}")
                continue
            db.add(Edge(
                source_id=src,
                target_id=tgt,
                relation_type=e["relation_type"],
                description=e.get("description"),
            ))

        db.commit()
        print(f"[OK] Seeded {len(data['nodes'])} nodes, {len(data['edges'])} edges")

    except Exception as ex:
        db.rollback()
        print(f"[ERR] Seed failed: {ex}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    run_seed()
