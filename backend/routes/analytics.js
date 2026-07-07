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

// GET /api/analytics/overview — 管理后台概览
router.get('/overview', (req, res) => {
  const totalJobs = db.prepare('SELECT COUNT(*) as c FROM jobs').get().c;
  const hotCount = db.prepare('SELECT COUNT(*) as c FROM jobs WHERE is_hot = 1').get().c;
  const totalViews = db.prepare("SELECT COUNT(*) as c FROM analytics WHERE action_type='view'").get().c;
  const totalUsers = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const totalResumes = db.prepare('SELECT COUNT(*) as c FROM hr_resumes').get().c;
  const topJob = db.prepare(`
    SELECT j.title, COUNT(*) as views FROM jobs j
    JOIN analytics a ON j.id = a.job_id AND a.action_type='view'
    GROUP BY j.id ORDER BY views DESC LIMIT 1
  `).get();

  res.json({ totalJobs, hotCount, totalViews, totalUsers, totalResumes, topJob: topJob || null });
});

// POST /api/analytics/apply-auto-hot — 自动标记热门
router.post('/apply-auto-hot', (req, res) => {
  // 取浏览最多的前 10 个岗位，标记为热门
  const topJobs = db.prepare(`
    SELECT j.id, COUNT(*) as views FROM jobs j
    JOIN analytics a ON j.id = a.job_id AND a.action_type='view'
    GROUP BY j.id ORDER BY views DESC LIMIT 10
  `).all();

  const ids = topJobs.map(j => j.id);
  // 清空原有热门标记
  db.prepare('UPDATE jobs SET is_hot = 0').run();
  // 标记新的热门
  const stmt = db.prepare('UPDATE jobs SET is_hot = 1 WHERE id = ?');
  const updateMany = db.transaction((items) => { for (const id of items) stmt.run(id); });
  updateMany(ids);

  res.json({ message: `已自动标记 ${ids.length} 个热门岗位`, affected: ids.length });
});

module.exports = router;
