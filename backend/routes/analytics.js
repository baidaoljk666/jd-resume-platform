/**
 * 热度统计分析路由
 */
const express = require('express');
const db = require('../db/init');

const router = express.Router();

// POST /api/analytics/record — 记录浏览/搜索
router.post('/record', (req, res) => {
  const { job_id, action_type, visitor_id } = req.body;

  if (!job_id || !action_type) {
    return res.status(400).json({ error: '缺少必要参数' });
  }

  db.prepare('INSERT INTO analytics (job_id, action_type, visitor_id) VALUES (?, ?, ?)')
    .run(job_id, action_type, visitor_id || 'anonymous');

  res.json({ message: '已记录' });
});

// GET /api/analytics/popular — 热门岗位排行
router.get('/popular', (req, res) => {
  const rows = db.prepare(`
    SELECT
      j.id, j.title, j.company, j.category, j.is_hot, j.salary_min, j.salary_max,
      COUNT(CASE WHEN a.action_type = 'view' THEN 1 END) as view_count,
      COUNT(CASE WHEN a.action_type = 'search' THEN 1 END) as search_count,
      COUNT(*) as total_count
    FROM jobs j
    LEFT JOIN analytics a ON j.id = a.job_id
    GROUP BY j.id
    ORDER BY total_count DESC, j.is_hot DESC
    LIMIT 20
  `).all();

  res.json(rows);
});

module.exports = router;
