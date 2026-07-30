/**
 * tree-view.js — 目录树视图
 */

/**
 * 节点类型 → 颜色（与图谱保持一致的小圆点）
 */
const TREE_DOT_COLORS = {
  concept: '#6366f1',
  theorem: '#22c55e',
  formula: '#f59e0b',
  method:  '#ef4444',
};

/**
 * 初始化目录树：拉取 /api/tree 然后渲染
 */
async function initTree() {
  const container = document.getElementById('tree-container');
  if (!container) return;

  container.innerHTML = '<p style="padding:12px;color:var(--text-muted);font-size:.85rem">加载中…</p>';

  const treeData = await fetchTree();
  if (!treeData || !Array.isArray(treeData.subjects)) {
    container.innerHTML = '<p style="padding:12px;color:#ef4444;font-size:.85rem">加载失败</p>';
    return;
  }

  container.innerHTML = '';
  container.appendChild(buildTreeHTML(treeData));

  // 默认展开第一个 subject 的第一个分类
  const firstToggle = container.querySelector('.tree-toggle');
  if (firstToggle) expandToggle(firstToggle);
}

/**
 * 构建完整树形 DOM
 * @param {{subjects: Array}} treeData
 * @returns {HTMLElement}
 */
function buildTreeHTML(treeData) {
  const root = document.createElement('div');

  treeData.subjects.forEach((subject, si) => {
    // Subject 标题行
    const subjectLabel = document.createElement('div');
    subjectLabel.className = 'tree-subject';
    subjectLabel.dataset.subject = subject.name;
    subjectLabel.textContent = subject.name;
    root.appendChild(subjectLabel);

    // 分类列表
    const catList = document.createElement('ul');

    // subject 直属节点（若有）
    if (Array.isArray(subject.nodes) && subject.nodes.length) {
      subject.nodes.forEach(node => {
        catList.appendChild(buildLeafItem(node));
      });
    }

    // 分类 categories
    if (Array.isArray(subject.categories)) {
      subject.categories.forEach((cat, ci) => {
        catList.appendChild(buildCategoryItem(cat, si === 0 && ci === 0));
      });
    }

    root.appendChild(catList);
  });

  return root;
}

/**
 * 构建分类行（可展开）
 * @param {Object} cat   { name, subcategories, nodes }
 * @param {boolean} expanded 是否默认展开
 */
function buildCategoryItem(cat, expanded = false) {
  const li = document.createElement('li');

  // 分类标题（可点击展开/收起）
  const toggle = document.createElement('div');
  toggle.className = 'tree-toggle' + (expanded ? ' expanded' : '');
  toggle.innerHTML = `<span class="tree-arrow">▶</span><span>${cat.name}</span>`;
  toggle.addEventListener('click', () => toggleTreeItem(toggle, children));

  const children = document.createElement('ul');
  children.className = 'tree-children' + (expanded ? ' open' : '');

  // 分类直属节点
  if (Array.isArray(cat.nodes) && cat.nodes.length) {
    cat.nodes.forEach(node => children.appendChild(buildLeafItem(node)));
  }

  // 子分类 subcategories
  if (Array.isArray(cat.subcategories) && cat.subcategories.length) {
    cat.subcategories.forEach(sub => {
      children.appendChild(buildSubcategoryItem(sub));
    });
  }

  li.appendChild(toggle);
  li.appendChild(children);
  return li;
}

/**
 * 构建子分类行（可展开）
 */
function buildSubcategoryItem(sub) {
  const li = document.createElement('li');

  const toggle = document.createElement('div');
  toggle.className = 'tree-toggle';
  toggle.style.paddingLeft = '22px';
  toggle.innerHTML = `<span class="tree-arrow">▶</span><span>${sub.name}</span>`;

  const children = document.createElement('ul');
  children.className = 'tree-children';

  if (Array.isArray(sub.nodes) && sub.nodes.length) {
    sub.nodes.forEach(node => children.appendChild(buildLeafItem(node)));
  }

  toggle.addEventListener('click', () => toggleTreeItem(toggle, children));

  li.appendChild(toggle);
  li.appendChild(children);
  return li;
}

/**
 * 构建叶节点行（可点击查看详情）
 * @param {{ id, name, node_type, exam_weight, difficulty }} node
 */
function buildLeafItem(node) {
  const li = document.createElement('li');
  const btn = document.createElement('div');
  btn.className = 'tree-leaf';
  btn.dataset.id = node.id;

  const dotColor = TREE_DOT_COLORS[node.node_type] || '#94a3b8';
  const stars    = renderStars(node.exam_weight || 0);

  btn.innerHTML = `
    <span class="node-dot" style="background:${dotColor}"></span>
    <span class="leaf-name">${node.name}</span>
    <span class="star-rating" style="margin-left:auto;font-size:.7rem">${stars}</span>
  `;

  btn.addEventListener('click', async () => {
    // 高亮选中
    document.querySelectorAll('.tree-leaf.active')
      .forEach(el => el.classList.remove('active'));
    btn.classList.add('active');

    // 加载详情
    const detail = await fetchNode(node.id);
    if (detail) {
      renderDetailPanel(detail, 'tree');
    }

    // 同步全局状态
    if (window.appState) window.appState.currentNodeId = node.id;
  });

  li.appendChild(btn);
  return li;
}

/**
 * 切换展开/收起
 */
function toggleTreeItem(toggle, children) {
  const isOpen = children.classList.contains('open');
  if (isOpen) {
    children.classList.remove('open');
    toggle.classList.remove('expanded');
  } else {
    expandToggle(toggle, children);
  }
}

/**
 * 展开某个 toggle（传入已知 children 或从 DOM 推断）
 */
function expandToggle(toggle, children) {
  if (!children) {
    // 尝试从相邻元素获取
    children = toggle.nextElementSibling;
  }
  if (children) children.classList.add('open');
  toggle.classList.add('expanded');
}

/**
 * 通过节点 ID 在树中选中并展开到该节点
 * @param {string} nodeId
 */
function selectTreeNode(nodeId) {
  const btn = document.querySelector(`.tree-leaf[data-id="${nodeId}"]`);
  if (!btn) return;

  // 展开所有父级
  let parent = btn.closest('.tree-children');
  while (parent) {
    parent.classList.add('open');
    const toggle = parent.previousElementSibling;
    if (toggle) toggle.classList.add('expanded');
    parent = parent.parentElement?.closest('.tree-children');
  }

  // 高亮
  document.querySelectorAll('.tree-leaf.active')
    .forEach(el => el.classList.remove('active'));
  btn.classList.add('active');

  // 滚动到视口
  btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
