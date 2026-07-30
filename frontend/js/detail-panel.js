/**
 * detail-panel.js — 渲染节点详情面板
 * 支持两种目标：
 *   - 图谱视图: aside #node-detail 侧滑面板 (#node-detail-body)
 *   - 目录视图: #detail-content
 */

/**
 * 生成星级 HTML（满分5星）
 * @param {number} value  1-5
 * @param {boolean} filled 是否实心
 */
function renderStars(value, max = 5) {
  let html = '';
  for (let i = 1; i <= max; i++) {
    html += i <= value
      ? '<span class="star-rating">★</span>'
      : '<span class="star-empty">★</span>';
  }
  return html;
}

/**
 * 节点类型 → badge class
 */
const NODE_TYPE_BADGE = {
  concept: 'badge-concept',
  theorem: 'badge-theorem',
  formula: 'badge-formula',
  method:  'badge-method',
};
const NODE_TYPE_LABEL = {
  concept: '概念',
  theorem: '定理',
  formula: '公式',
  method:  '方法',
};

/**
 * 科目 → badge class
 */
const SUBJECT_BADGE = {
  '高等数学': 'badge-gaoshu',
  '线性代数': 'badge-xianxing',
};

/**
 * 构建详情 HTML 字符串
 * @param {Object} node  来自 fetchNode() 的完整节点数据
 * @returns {string}
 */
function buildDetailHTML(node) {
  const typeLabel   = NODE_TYPE_LABEL[node.node_type]  || node.node_type || '—';
  const typeBadge   = NODE_TYPE_BADGE[node.node_type]  || 'badge-concept';
  const subjBadge   = SUBJECT_BADGE[node.subject]      || '';
  const examStars   = renderStars(node.exam_weight  || 0);
  const diffStars   = renderStars(node.difficulty   || 0);

  // 关联节点列表
  let relatedHTML = '';
  if (Array.isArray(node.related_nodes) && node.related_nodes.length) {
    const items = node.related_nodes.map(r => `
      <button class="related-node-btn" data-id="${r.id}" onclick="openNodeDetail('${r.id}')">
        <span class="node-dot" style="background:${r.color || '#94a3b8'}"></span>
        <span>${r.name}</span>
        <span class="related-rel">${r.relation || ''}</span>
      </button>`).join('');
    relatedHTML = `
      <div class="detail-section">
        <h3>关联节点</h3>
        <div class="related-list">${items}</div>
      </div>`;
  }

  // 前置节点
  let prereqHTML = '';
  if (Array.isArray(node.prerequisites) && node.prerequisites.length) {
    const items = node.prerequisites.map(r => `
      <button class="related-node-btn" data-id="${r.id}" onclick="openNodeDetail('${r.id}')">
        <span class="node-dot" style="background:${r.color || '#94a3b8'}"></span>
        <span>${r.name}</span>
        <span class="related-rel">前置</span>
      </button>`).join('');
    prereqHTML = `
      <div class="detail-section">
        <h3>前置知识</h3>
        <div class="related-list">${items}</div>
      </div>`;
  }

  // 公式块
  const formulaHTML = node.formula
    ? `<div class="detail-section"><h3>公式</h3><div class="formula-block">\\[${node.formula}\\]</div></div>`
    : '';

  // 描述
  const descHTML = node.description
    ? `<div class="detail-section"><h3>描述</h3><p>${node.description}</p></div>`
    : '';

  // 备注
  const noteHTML = node.notes
    ? `<div class="detail-section"><h3>备注</h3><p>${node.notes}</p></div>`
    : '';

  // 标签（后端返回 [{id, tag}, ...]，取 .tag 字段）
  const tagList = Array.isArray(node.tags) ? node.tags.map(t => typeof t === 'string' ? t : t.tag).filter(Boolean) : [];
  const tagsHTML = tagList.length
    ? `<div class="detail-section"><h3>标签</h3><p>${tagList.map(t => `<span class="badge badge-concept">${t}</span>`).join(' ')}</p></div>`
    : '';

  return `
    <h2>${node.name || node.label || '—'}</h2>
    <div>
      <span class="badge ${subjBadge}">${node.subject || ''}</span>
      <span class="badge ${typeBadge}">${typeLabel}</span>
      ${node.category ? `<span class="badge badge-concept">${node.category}</span>` : ''}
    </div>
    <div class="detail-meta">
      <span><strong>考频：</strong>${examStars}</span>
      <span><strong>难度：</strong>${diffStars}</span>
      ${node.subcategory ? `<span><strong>子类：</strong>${node.subcategory}</span>` : ''}
    </div>
    ${formulaHTML}
    ${descHTML}
    ${noteHTML}
    ${tagsHTML}
    ${prereqHTML}
    ${relatedHTML}
    <button class="btn-view-graph" onclick="viewNodeInGraph('${node.id}')">在图谱中查看 →</button>
  `;
}

/**
 * 渲染节点详情
 * @param {Object} node        完整节点数据
 * @param {'graph'|'tree'} target  渲染目标
 */
function renderDetailPanel(node, target = 'graph') {
  if (!node) return;

  const html = buildDetailHTML(node);

  if (target === 'graph') {
    // 侧滑面板
    const titleEl = document.getElementById('node-detail-title');
    const bodyEl  = document.getElementById('node-detail-body');
    if (titleEl) titleEl.textContent = node.name || node.label || '节点详情';
    if (bodyEl)  bodyEl.innerHTML = html;
    openNodeDetailPanel();
  } else {
    // 目录视图详情区
    const contentEl = document.getElementById('detail-content');
    if (contentEl) contentEl.innerHTML = html;
  }

  // 渲染 LaTeX 公式
  if (window.MathJax && window.MathJax.typesetPromise) {
    window.MathJax.typesetPromise().catch(err => console.warn('[MathJax]', err));
  }
}

/** 打开侧滑面板 */
function openNodeDetailPanel() {
  const panel   = document.getElementById('node-detail');
  const overlay = document.getElementById('overlay');
  if (panel)   panel.classList.add('node-detail-open');
  if (overlay) overlay.hidden = false;
}

/** 关闭侧滑面板 */
function closeNodeDetailPanel() {
  const panel   = document.getElementById('node-detail');
  const overlay = document.getElementById('overlay');
  if (panel)   panel.classList.remove('node-detail-open');
  if (overlay) overlay.hidden = true;
}
