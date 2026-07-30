from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from collections import defaultdict

from database import get_db
from models import Node
from schemas import TreeOut, TreeSubject, TreeCategory, TreeSubcategory, TreeNode

router = APIRouter(prefix="/api/tree", tags=["tree"])


@router.get("", response_model=TreeOut)
def get_tree(db: Session = Depends(get_db)):
    nodes = db.query(Node).order_by(Node.subject, Node.category, Node.subcategory, Node.id).all()

    # Group: subject → category → subcategory → [nodes]
    structure: dict[str, dict[str, dict[str, list[Node]]]] = defaultdict(
        lambda: defaultdict(lambda: defaultdict(list))
    )
    for node in nodes:
        sub = structure[node.subject][node.category][node.subcategory or ""]
        sub.append(node)

    subjects: list[TreeSubject] = []
    for subj_name, categories in structure.items():
        cats: list[TreeCategory] = []
        for cat_name, subcategories in categories.items():
            subcats: list[TreeSubcategory] = []
            direct_nodes: list[TreeNode] = []
            for subcat_name, cat_nodes in subcategories.items():
                tnodes = [
                    TreeNode(
                        id=n.id,
                        name=n.name,
                        node_type=n.node_type,
                        exam_weight=n.exam_weight,
                        difficulty=n.difficulty,
                    )
                    for n in cat_nodes
                ]
                if subcat_name:
                    subcats.append(TreeSubcategory(name=subcat_name, nodes=tnodes))
                else:
                    direct_nodes.extend(tnodes)
            cats.append(TreeCategory(name=cat_name, subcategories=subcats, nodes=direct_nodes))
        subjects.append(TreeSubject(name=subj_name, categories=cats))

    return TreeOut(subjects=subjects)
