/**
 * graph-view.js — Cytoscape 图谱视图
 */

/** Cytoscape 实例 */
let cy = null;

/** 当前布局名称列表，循环切换 */
const LAYOUTS = ['cose', 'breadthfirst', 'circle', 'grid'];
let currentLayoutIdx = 0;

/**
 * 按 relation_type 返回边的颜色
 */
function edgeColor(relType) {
  switch (relType) {
    case 'prerequisite': return '#ef4444';
    case 'includes':     return '#22c55e';
    case 'related':      return '#64748b';
    default:             return '#475569';
  }
}

/**
 * 初始化 Cytoscape 实例（空图）
 */
function initGraph() {
  cy = cytoscape({
    container: document.getElementById('cy'),
    elements: [],
    style: [
      // 节点默认样式
      {
        selector: 'node',
        style: {
          'background-color': 'data(color)',
          'shape':             'data(shape)',
          'label':             'data(label)',
          'color':             '#f1f5f9',
          'font-size':         '11px',
          'text-valign':       'bottom',
          'text-halign':       'center',
          'text-margin-y':     4,
          'text-wrap':         'wrap',
          'text-max-width':    '80px',
          'width':             36,
          'height':            36,
          'border-width':      2,
          'border-color':      'rgba(255,255,255,0.15)',
          'border-opacity':    1,
        }
      },
      // 节点高亮（被选中）
      {
        selector: 'node:selected',
        style: {
          'border-width': 3,
          'border-color': '#6366f1',
          'overlay-color': '#6366f1',
          'overlay-opacity': 0.15,
        }
      },
      // 节点悬停
      {
        selector: 'node.hover',
        style: {
          'border-width': 2,
          'border-color': '#f1f5f9',
          'z-index': 10,
        }
      },
      // 边默认样式
      {
        selector: 'edge',
        style: {
          'line-color':         'data(edgeColor)',
          'target-arrow-color': 'data(edgeColor)',
          'target-arrow-shape': 'triangle',
          'curve-style':        'bezier',
          'width':              1.5,
          'opacity':            0.6,
          'label':              '',
          'font-size':          '9px',
          'color':              '#94a3b8',
          'text-rotation':      'autorotate',
        }
      },
      // 边高亮
      {
        selector: 'edge:selected, edge.highlighted',
        style: { 'opacity': 1, 'width': 2.5 }
      },
      // 淡化未选中节点
      {
        selector: '.dimmed',
        style: { 'opacity': 0.2 }
      },
    ],
    layout: { name: 'cose', animate: true, animationDuration: 600 },
    // 交互设置
    userZoomingEnabled:    true,
    userPanningEnabled:    true,
    boxSelectionEnabled:   false,
    autounselectify:       false,
    wheelSensitivity:      0.3,
  });

  // 绑定节点点击事件
  cy.on('tap', 'node', async (evt) => {
    const nodeId = evt.target.data('id');
    highlightConnected(evt.target);
    const nodeData = await fetchNode(nodeId);
    if (nodeData) {
      renderDetailPanel(nodeData, 'graph');
    }
  });

  // 点击空白区域 — 清除高亮
  cy.on('tap', (evt) => {
    if (evt.target === cy) {
      cy.elements().removeClass('dimmed highlighted');
    }
  });

  // 节点悬停高亮
  cy.on('mouseover', 'node', (evt) => evt.target.addClass('hover'));
  cy.on('mouseout',  'node', (evt) => evt.target.removeClass('hover'));

  // 绑定控制按钮
  document.getElementById('btn-zoom-in') ?.addEventListener('click', zoomIn);
  document.getElementById('btn-zoom-out')?.addEventListener('click', zoomOut);
  document.getElementById('btn-fit')     ?.addEventListener('click', fitView);
  document.getElementById('btn-layout')  ?.addEventListener('click', changeLayout);
}

/**
 * 高亮当前节点及其直接相邻元素，其余淡化
 */
function highlightConnected(node) {
  const neighborhood = node.closedNeighborhood();
  cy.elements().addClass('dimmed');
  neighborhood.removeClass('dimmed').addClass('highlighted');
  neighborhood.edges().style({ opacity: 1 });
}

/**
 * 从 API 加载图谱数据并渲染
 * @param {string|null} subject  null=全部
 */
async function loadGraph(subject = null) {
  if (!cy) return;

  // 显示加载状态
  showGraphLoading(true);

  const data = subject ? await fetchSubjectGraph(subject) : await fetchGraph();

  showGraphLoading(false);

  if (!data) {
    console.warn('[graph-view] 加载图谱数据失败');
    return;
  }

  // 为每条边附加 edgeColor
  const edges = (data.edges || []).map(e => ({
    data: {
      ...e.data,
      edgeColor: edgeColor(e.data.relation_type),
    }
  }));

  cy.elements().remove();
  cy.add([...(data.nodes || []), ...edges]);

  runLayout(LAYOUTS[currentLayoutIdx]);
}

/**
 * 运行指定布局
 */
function runLayout(name) {
  if (!cy) return;
  const opts = {
    cose:         { name: 'cose',         animate: true,  animationDuration: 800, nodeRepulsion: 4500, idealEdgeLength: 100 },
    breadthfirst: { name: 'breadthfirst', animate: true,  animationDuration: 600, directed: false },
    circle:       { name: 'circle',       animate: true,  animationDuration: 600 },
    grid:         { name: 'grid',         animate: true,  animationDuration: 600 },
  };
  cy.layout(opts[name] || { name }).run();
}

/**
 * 高亮并居中某个节点
 * @param {string} nodeId
 */
function highlightNode(nodeId) {
  if (!cy) return;
  const node = cy.getElementById(nodeId);
  if (!node || node.empty()) return;
  cy.elements().removeClass('dimmed highlighted');
  highlightConnected(node);
  cy.animate({ center: { eles: node }, zoom: 1.8 }, { duration: 400 });
  node.select();
}

// ===== 控制函数 =====
function zoomIn()  { cy?.zoom({ level: cy.zoom() * 1.3, renderedPosition: { x: cy.width()/2, y: cy.height()/2 }}); }
function zoomOut() { cy?.zoom({ level: cy.zoom() / 1.3, renderedPosition: { x: cy.width()/2, y: cy.height()/2 }}); }
function fitView()  { cy?.fit(undefined, 40); }

function changeLayout() {
  currentLayoutIdx = (currentLayoutIdx + 1) % LAYOUTS.length;
  runLayout(LAYOUTS[currentLayoutIdx]);
}

/** 显示/隐藏加载遮罩 */
function showGraphLoading(show) {
  let el = document.getElementById('graph-loading');
  if (!el) {
    el = document.createElement('div');
    el.id = 'graph-loading';
    el.className = 'graph-loading';
    el.textContent = '加载中…';
    document.getElementById('cy')?.appendChild(el);
  }
  el.classList.toggle('hidden', !show);
}
