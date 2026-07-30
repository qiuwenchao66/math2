/**
 * api.js — 封装所有后端 API 请求
 * 所有函数在出错时返回 null，而非抛出异常。
 */

// 优先使用 config.js 里的生产地址，本地开发默认 4001
const API = (window.APP_CONFIG && window.APP_CONFIG.API_BASE) || 'http://localhost:4001/api';

/**
 * 通用 fetch 包装，统一处理错误
 * @param {string} url
 * @returns {Promise<any|null>}
 */
async function apiFetch(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.warn(`[API] ${res.status} ${res.statusText} — ${url}`);
      return null;
    }
    return await res.json();
  } catch (err) {
    console.error(`[API] 请求失败: ${url}`, err);
    return null;
  }
}

/**
 * 获取完整知识图谱
 * @returns {Promise<{nodes:Array, edges:Array}|null>}
 */
async function fetchGraph() {
  return apiFetch(`${API}/graph`);
}

/**
 * 按科目获取知识图谱
 * @param {string} subject  e.g. '高等数学' | '线性代数'
 * @returns {Promise<{nodes:Array, edges:Array}|null>}
 */
async function fetchSubjectGraph(subject) {
  return apiFetch(`${API}/graph/subject/${encodeURIComponent(subject)}`);
}

/**
 * 获取以某节点为中心的子图
 * @param {string} nodeId
 * @param {number} hops   跳数，默认 2
 * @returns {Promise<{nodes:Array, edges:Array}|null>}
 */
async function fetchSubgraph(nodeId, hops = 2) {
  return apiFetch(`${API}/graph/subgraph/${encodeURIComponent(nodeId)}?hops=${hops}`);
}

/**
 * 获取完整目录树
 * @returns {Promise<{subjects:Array}|null>}
 */
async function fetchTree() {
  return apiFetch(`${API}/tree`);
}

/**
 * 获取单个节点完整详情（含 tags[]）
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
async function fetchNode(id) {
  return apiFetch(`${API}/nodes/${encodeURIComponent(id)}`);
}

/**
 * 搜索节点
 * @param {string} q  搜索关键词
 * @returns {Promise<Array|null>}
 */
async function searchNodes(q) {
  if (!q || !q.trim()) return [];
  return apiFetch(`${API}/search?q=${encodeURIComponent(q.trim())}`);
}
