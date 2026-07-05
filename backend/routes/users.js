/**
 * 用户管理路由 - 仅管理员
 */
const express = require('express');
const db = require('../db/init');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// GET /api/users — 用户列表
router.get('/', authMiddleware, adminMiddleware, (req, res) => {
  const users = db.prepare('SELECT id, username, role, created_at FROM users ORDER BY created_at DESC').all();
  res.json(users);
});

// DELETE /api/users/:id — 删除用户（不能删自己）
router.delete('/:id', authMiddleware, adminMiddleware, (req, res) => {
  const targetId = parseInt(req.params.id);

  if (targetId === req.user.id) {
    return res.status(400).json({ error: '不能删除自己的账号' });
  }

  const result = db.prepare('DELETE FROM users WHERE id = ?').run(targetId);
  if (result.changes === 0) return res.status(404).json({ error: '用户不存在' });
  res.json({ message: '用户已删除' });
});

module.exports = router;
