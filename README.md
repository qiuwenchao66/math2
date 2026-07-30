# 数学二知识图谱 Web

考研数学二知识点可视化图谱与目录导航系统。

## 项目结构

```
数二知识图谱/
├── backend/                    # FastAPI 后端
│   ├── main.py                 # 应用入口，含 lifespan（自动建表+首次种子导入）
│   ├── database.py             # SQLite 引擎/会话
│   ├── models.py               # Node/Edge/Tag ORM
│   ├── schemas.py              # Pydantic 请求/响应
│   ├── routers/                # API 路由
│   │   ├── nodes.py            # 节点 CRUD + prerequisites/related_nodes
│   │   ├── edges.py            # 关系 CRUD
│   │   ├── graph.py            # Cytoscape 格式图数据 + 子图
│   │   ├── tree.py             # 目录树结构
│   │   └── search.py           # LIKE 全文搜索
│   ├── seed/
│   │   ├── seed_data.json      # 92 节点 + 133 关系边
│   │   └── seed.py             # 导入脚本
│   ├── math2.db                # SQLite 数据库（自动创建）
│   └── requirements.txt
│
└── frontend/                   # 原生 HTML/JS 前端
    ├── index.html              # 单页面
    ├── css/main.css            # 全局深色主题
    ├── css/graph.css           # 图谱容器 + 侧滑面板
    ├── css/tree.css            # 目录树 + 详情面板
    ├── js/api.js               # 后端调用封装
    ├── js/graph-view.js        # Cytoscape 图谱
    ├── js/tree-view.js         # 树形目录
    ├── js/detail-panel.js      # 节点详情渲染
    ├── js/app.js               # 全局状态 + 路由
    └── lib/cytoscape.min.js    # Cytoscape.js（本地）
```

## 启动步骤

### 1. 安装后端依赖

```bash
cd 数二知识图谱/backend
pip install -r requirements.txt
```

### 2. 启动后端（端口 8001）

```bash
python -m uvicorn main:app --host 127.0.0.1 --port 8001 --reload
```

首次启动会自动创建 `math2.db` 并导入 92 个知识点与 133 条关系。

访问 `http://127.0.0.1:8001/docs` 查看 Swagger API 文档。

### 3. 启动前端（端口 3000）

```bash
cd 数二知识图谱/frontend
python -m http.server 3000
```

打开 `http://127.0.0.1:3000/` 使用。

## 主要接口

| Method | Path | 说明 |
|---|---|---|
| GET | `/api/graph` | 完整图谱（Cytoscape 格式） |
| GET | `/api/graph/subject/{subject}` | 按科目过滤 |
| GET | `/api/graph/subgraph/{id}?hops=2` | N-hop 邻域子图 |
| GET | `/api/tree` | 层级目录 |
| GET | `/api/nodes/{id}` | 单节点详情（含 prerequisites/related_nodes） |
| GET | `/api/search?q=` | 全文搜索 |
| GET | `/api/nodes` `POST/PUT/DELETE` | 节点 CRUD |
| GET | `/api/edges` `POST/DELETE` | 关系 CRUD |
| POST | `/api/admin/seed` | 清空并重新导入种子数据 |

## 数据规模

- **92 个知识点** 覆盖数学二全部考纲：
  - 高等数学（55）：函数极限连续、导数微分、积分、多元函数、微分方程
  - 线性代数（37）：行列式、矩阵、向量组、线性方程组、特征值、二次型
- **133 条关系边**：prerequisite / includes / applies_to / related

## 前端交互

- **图谱视图**：Cytoscape.js 力导向布局，点击节点右侧滑出详情面板并高亮邻居
- **目录视图**：左侧树形导航，右侧详情面板显示公式（MathJax LaTeX 渲染）
- **科目筛选**：全部 / 高等数学 / 线性代数
- **搜索**：顶栏搜索框，防抖 300ms，下拉结果点击跳转
- **URL Hash**：`#tab=graph&node=25` 可分享

## 快捷键

- `Esc` — 关闭侧滑详情面板

## 配置端口

- 后端：8001（`main.py` 未硬编码，通过 uvicorn 参数）
- 前端 API 指向：`frontend/js/api.js` 顶部的 `API` 常量
