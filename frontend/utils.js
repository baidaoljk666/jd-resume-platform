/**
 * 工具函数 + API 调用
 */

// ---------- API 配置 ----------
const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || !window.location.hostname
  ? 'http://localhost:3001'
  : window.__API_BASE__ || ''; // 生产环境通过构建注入或留空（同源）

// ---------- 通用 fetch 封装 ----------
async function apiGet(path) {
  const resp = await fetch(`${API_BASE}${path}`, {
    headers: { ...window.authHeaders?.() || {} },
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || '请求失败');
  return data;
}

async function apiPost(path, body) {
  const resp = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...window.authHeaders?.() || {},
    },
    body: JSON.stringify(body),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || '请求失败');
  return data;
}

async function apiPut(path, body) {
  const resp = await fetch(`${API_BASE}${path}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...window.authHeaders?.() || {},
    },
    body: JSON.stringify(body),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || '请求失败');
  return data;
}

async function apiDelete(path) {
  const resp = await fetch(`${API_BASE}${path}`, {
    method: 'DELETE',
    headers: { ...window.authHeaders?.() || {} },
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || '请求失败');
  return data;
}

// ---------- 存储 ----------
function getStored(key, def = null) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : def;
  } catch { return def; }
}

function setStored(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); }
  catch {}
}

// ---------- 格式化 ----------
function scoreColor(s) {
  if (s >= 80) return '#22c55e';
  if (s >= 60) return '#eab308';
  if (s >= 40) return '#f97316';
  return '#ef4444';
}

function scoreLabel(s) {
  if (s >= 80) return '非常匹配';
  if (s >= 60) return '比较匹配';
  if (s >= 40) return '部分匹配';
  return '差距较大';
}

function salaryStr(min, max) {
  if (!min && !max) return '面议';
  if (min && max) return `${min}K-${max}K`;
  if (min) return `${min}K 起`;
  return `最高 ${max}K`;
}

function escHtml(s) {
  if (!s) return '';
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

// ---------- 防抖 ----------
function debounce(fn, ms = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

// ---------- 导出 ----------
function exportText(content, filename = '简历.txt') {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function exportMarkdown(content, filename = '简历.md') {
  exportText(content, filename);
}

// ---------- DOM 辅助 ----------
function $(sel, ctx = document) { return ctx.querySelector(sel); }
function $$(sel, ctx = document) { return [...ctx.querySelectorAll(sel)]; }

// ---------- Toast ----------
function toast(msg, type = '') {
  const container = $('#toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${type ? 'toast-' + type : ''}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 3000);
}

// ---------- 加载脚本 ----------
function loadScript(url) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}
