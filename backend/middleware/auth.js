/**
 * JWT 认证中间件
 */
const jwt = require('jsonwebtoken');
const config = require('../config');

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '未登录，请先登录' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: '登录已过期，请重新登录' });
  }
}

function adminMiddleware(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: '无权限，仅管理员可操作' });
  }
  next();
}

function hrAdminMiddleware(req, res, next) {
  if (req.user.role !== 'hr' && req.user.role !== 'admin') {
    return res.status(403).json({ error: '无权限，仅 HR 和管理员可操作' });
  }
  next();
}

module.exports = { authMiddleware, adminMiddleware, hrAdminMiddleware };
