/**
 * JD Match 求职辅助平台 — 后端服务器
 */
const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');

// 初始化数据库
const db = require('./db/init');

const app = express();

// ---------- 中间件 ----------
app.use(cors({
  origin: '*',
  credentials: true,
}));
app.use(express.json({ limit: '5mb' }));

// ---------- API 路由 ----------
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/users',     require('./routes/users'));
app.use('/api/jobs',      require('./routes/jobs'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/hr',         require('./routes/hr'));

// ---------- 健康检查 ----------
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ---------- 托管前端静态文件 ----------
const frontendPath = path.resolve(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));
// 所有非 API 请求返回 index.html（SPA 支持）
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: '接口不存在' });
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// ---------- 启动 ----------
app.listen(config.port, '0.0.0.0', () => {
  console.log(`🚀 JD Match 平台已启动: http://localhost:${config.port}`);
  console.log(`📡 API: http://localhost:${config.port}/api`);
  console.log(`🔑 测试账号: admin / admin123`);
});
