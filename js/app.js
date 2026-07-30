/**
 * app.js — 全局应用入口
 * 管理状态、路由、tab切换、搜索、键盘快捷键
 */

/** 全局状态 */
const appState = {
  currentTab:     'graph',   // 'graph' | 'tree'
  currentSubject: null,      // null | '高等数学' | '线性代数'
  currentNodeId:  null,      // 当前选中节点 ID
};

// ===== 防抖工具 =====
function debounce(fn, delay) {
  let timer;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

// ===== Tab 切换 =====
function switchTab(tab) {
  appState.currentTab = tab;

  // 更新 tab 按钮状态
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  // 显示/隐藏视图面板
  document.getElementById('graph-view')?.classList.toggle('active', tab === 'graph');
  document.getElementById('tree-view') ?.classList.toggle('active', tab === 'tree');

  // 切换到图谱时 resize（Cytoscape 需要重算容器尺寸）
  if (tab === 'graph' && cy) {
    requestAnimationFrame(() => cy.resize());
  }

  // 更新 URL hash
  history.replaceState(null, '', `#tab=${tab}`);
}

// ===== 科目筛选 =====
function setSubjectFilter(subject) {
  appState.currentSubject = subject === 'all' ? null : subject;

  // 更新按钮激活状态
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.subject === (subject || 'all'));
  });

  // 重新加载图谱
  loadGraph(appState.currentSubject);
}

// ===== 搜索 =====
async function handleSearch(q) {
  const dropdown = document.getElementById('search-results');
  if (!dropdown) return;

  if (!q.trim()) {
    dropdown.hidden = true;
    dropdown.innerHTML = '';
    return;
  }

  const results = await searchNodes(q);
  dropdown.innerHTML = '';

  if (!results || results.length === 0) {
    dropdown.innerHTML = '<div class="search-empty">无匹配结果</div>';
    dropdown.hidden = false;
    return;
  }

  results.forEach(item => {
    const el = document.createElement('div');
    el.className = 'search-item';
    el.innerHTML = `
      <div class="s-name">${item.name}</div>
      <div class="s-meta">${item.subject || ''} · ${item.category || ''} · ${item.node_type || ''}</div>
    `;
    el.addEventListener('click', () => {
      dropdown.hidden = true;
      document.getElementById('search-input').value = item.name;
      openNodeDetail(item.id);
    });
    dropdown.appendChild(el);
  });

  dropdown.hidden = false;
}

// ===== 打开节点详情 =====
async function openNodeDetail(nodeId) {
  appState.currentNodeId = nodeId;

  const node = await fetchNode(nodeId);
  if (!node) return;

  if (appState.currentTab === 'graph') {
    // 图谱视图：高亮节点 + 侧滑面板
    renderDetailPanel(node, 'graph');
    highlightNode(nodeId);
  } else {
    // 目录视图：更新详情面板 + 树中选中
    renderDetailPanel(node, 'tree');
    selectTreeNode(nodeId);
  }

  // 更新 hash
  history.replaceState(null, '', `#tab=${appState.currentTab}&node=${nodeId}`);
}

// ===== 在图谱中查看（从目录视图触发）=====
function viewNodeInGraph(nodeId) {
  switchTab('graph');
  openNodeDetail(nodeId);
}

// ===== URL Hash 路由 =====
function parseHash() {
  const hash = location.hash.slice(1);  // 去掉 #
  const params = {};
  hash.split('&').forEach(seg => {
    const [k, v] = seg.split('=');
    if (k) params[k] = decodeURIComponent(v || '');
  });
  return params;
}

function applyHash() {
  const params = parseHash();
  if (params.tab && (params.tab === 'graph' || params.tab === 'tree')) {
    switchTab(params.tab);
  }
  if (params.node) {
    openNodeDetail(params.node);
  }
}

// ===== 初始化 =====
document.addEventListener('DOMContentLoaded', () => {

  // 1. 初始化子模块
  initGraph();
  initTree();

  // 2. 初次加载图谱数据
  loadGraph(null);

  // 3. Tab 切换事件
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // 4. 科目筛选按钮事件
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => setSubjectFilter(btn.dataset.subject));
  });

  // 5. 搜索框 input 事件（防抖 300ms）
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', debounce(e => handleSearch(e.target.value), 300));

    // 点击外部关闭下拉
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrapper')) {
        const dd = document.getElementById('search-results');
        if (dd) dd.hidden = true;
      }
    });
  }

  // 6. 关闭侧滑面板
  document.getElementById('node-detail-close')?.addEventListener('click', closeNodeDetailPanel);
  document.getElementById('overlay')          ?.addEventListener('click', closeNodeDetailPanel);

  // 7. Esc 键关闭面板
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeNodeDetailPanel();
  });

  // 8. URL hash 路由
  window.addEventListener('hashchange', applyHash);
  applyHash();

  // 9. 确保图谱视图默认可见
  switchTab('graph');
});
