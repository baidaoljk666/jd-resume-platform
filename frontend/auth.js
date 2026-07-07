/**
 * 认证模块 - 登录/注册/权限管理
 */
const AUTH_KEY = 'jd_auth';

// ---------- 获取当前用户 ----------
function getCurrentUser() {
  const data = localStorage.getItem(AUTH_KEY);
  if (!data) return null;
  try {
    const parsed = JSON.parse(data);
    // 检查 token 是否过期
    const payload = parseJWT(parsed.token);
    if (!payload || payload.exp * 1000 < Date.now()) {
      logout();
      return null;
    }
    return { ...parsed.user, token: parsed.token };
  } catch {
    return null;
  }
}

// ---------- 解析 JWT ----------
function parseJWT(token) {
  try {
    const base64 = token.split('.')[1];
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

// ---------- 是否已登录 ----------
function isLoggedIn() {
  return getCurrentUser() !== null;
}

// ---------- 是否是管理员 ----------
function isAdmin() {
  const user = getCurrentUser();
  return user && user.role === 'admin';
}

// ---------- 登录 ----------
async function login(username, password) {
  const resp = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || '登录失败');
  localStorage.setItem(AUTH_KEY, JSON.stringify(data));
  return data;
}

// ---------- 注册 ----------
async function register(username, password, role) {
  const resp = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, role }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || '注册失败');
  localStorage.setItem(AUTH_KEY, JSON.stringify(data));
  return data;
}

// ---------- 退出 ----------
function logout() {
  localStorage.removeItem(AUTH_KEY);
  // 重新加载页面，彻底清除上一个用户的页面数据
  window.location.reload();
}

// ---------- 获取认证头 ----------
function authHeaders() {
  const user = getCurrentUser();
  return user ? { 'Authorization': `Bearer ${user.token}` } : {};
}

// ---------- 登录状态变更回调 ----------
let onAuthChangeCallback = null;

function onAuthChange(callback) {
  onAuthChangeCallback = callback;
}

function notifyAuthChange() {
  if (onAuthChangeCallback) onAuthChangeCallback(getCurrentUser());
}
