/**
 * 岗位路由 - CRUD + 推荐
 */
const express = require('express');
const db = require('../db/init');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// 辅助：解析 DB 中的 JSON 字段
function formatJob(row) {
  return {
    ...row,
    requirements: parseJSON(row.requirements, []),
    tags: parseJSON(row.tags, []),
  };
}

function parseJSON(str, def) {
  try { return JSON.parse(str); } catch { return def; }
}

// GET /api/jobs — 岗位列表（支持搜索+分类筛选）
router.get('/', (req, res) => {
  const { search, category, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let sql = 'SELECT * FROM jobs WHERE 1=1';
  const params = [];

  if (search) {
    sql += ' AND (title LIKE ? OR description LIKE ? OR company LIKE ? OR tags LIKE ?)';
    const q = `%${search}%`;
    params.push(q, q, q, q);
  }

  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }

  // 统计总数
  const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total');
  const { total } = db.prepare(countSql).get(...params);

  sql += ' ORDER BY is_hot DESC, created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  const rows = db.prepare(sql).all(...params);

  res.json({
    total,
    page: parseInt(page),
    limit: parseInt(limit),
    data: rows.map(formatJob),
  });
});

// GET /api/jobs/categories — 分类列表
router.get('/categories', (req, res) => {
  const rows = db.prepare('SELECT category, COUNT(*) as count FROM jobs GROUP BY category ORDER BY count DESC').all();
  res.json(rows);
});

// GET /api/jobs/recommend — 根据技能推荐岗位
router.get('/recommend', (req, res) => {
  const { skills, major } = req.query;

  if (!skills && !major) {
    return res.status(400).json({ error: '请提供技能或专业信息' });
  }

  const allJobs = db.prepare('SELECT * FROM jobs').all().map(formatJob);

  const skillList = skills ? skills.split(',').map(s => s.trim().toLowerCase()) : [];

  const scored = allJobs.map(job => {
    let score = 0;
    let reasons = [];

    // 技能匹配
    if (skillList.length > 0) {
      const allJobSkills = [...(job.requirements || []), ...(job.tags || [])]
        .map(s => s.toLowerCase());
      const matched = skillList.filter(s => allJobSkills.some(js => js.includes(s) || s.includes(js)));
      score += (matched.length / Math.max(skillList.length, 1)) * 60;
      if (matched.length > 0) reasons.push(`匹配 ${matched.length}/${skillList.length} 项技能`);
    }

    // 专业匹配
    if (major && job.major) {
      const jobMajors = job.major.split(/[/、,]/).map(m => m.trim().toLowerCase());
      const userMajor = major.toLowerCase();
      if (jobMajors.some(m => m.includes(userMajor) || userMajor.includes(m) || m === '不限' || m === '不限')) {
        score += 20;
        reasons.push('专业匹配');
      }
    }

    // 热门加分
    if (job.is_hot) score += 5;

    // 无歧视加分
    if (job.no_gender_discrimination) score += 2;

    return {
      ...job,
      matchScore: Math.round(score),
      matchReasons: reasons,
    };
  });

  // 按匹配度排序
  scored.sort((a, b) => b.matchScore - a.matchScore);

  res.json(scored.slice(0, 20));
});

// GET /api/jobs/major/:major — 根据专业推荐岗位
router.get('/major/:major', (req, res) => {
  const major = req.params.major.toLowerCase();
  const allJobs = db.prepare('SELECT * FROM jobs').all().map(formatJob);

  const scored = allJobs.map(job => {
    let score = 0;
    const jobMajors = (job.major || '').split(/[/、,]/).map(m => m.trim().toLowerCase());

    if (jobMajors.some(m => m === '不限')) {
      score = 60;
    } else if (jobMajors.some(m => m.includes(major) || major.includes(m))) {
      score = 90;
    } else if (jobMajors.some(m => {
      // 部分匹配（如"计算机"匹配"计算机科学与技术"）
      const mWords = m.split(' ');
      return mWords.some(w => major.includes(w) || w.includes(major));
    })) {
      score = 70;
    }

    if (job.is_hot) score += 5;
    if (job.no_gender_discrimination) score += 2;

    return { ...job, matchScore: Math.round(score) };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);
  res.json(scored.filter(j => j.matchScore > 0).slice(0, 15));
});

// GET /api/jobs/:id — 岗位详情
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: '岗位不存在' });
  }
  res.json(formatJob(row));
});

// POST /api/jobs — 新增岗位（admin）
router.post('/', authMiddleware, adminMiddleware, (req, res) => {
  const { title, company, location, description, requirements, salary_min, salary_max, experience, education, major, no_gender_discrimination, is_hot, category, tags } = req.body;

  if (!title) return res.status(400).json({ error: '岗位名称不能为空' });

  const result = db.prepare(`
    INSERT INTO jobs (title, company, location, description, requirements, salary_min, salary_max, experience, education, major, no_gender_discrimination, is_hot, category, tags)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    title, company || '', location || '', description || '',
    JSON.stringify(requirements || []),
    salary_min || 0, salary_max || 0,
    experience || '', education || '', major || '',
    no_gender_discrimination || 0, is_hot || 0, category || '', JSON.stringify(tags || [])
  );

  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(formatJob(job));
});

// PUT /api/jobs/:id — 编辑岗位（admin）
router.put('/:id', authMiddleware, adminMiddleware, (req, res) => {
  const existing = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: '岗位不存在' });

  const fields = ['title', 'company', 'location', 'description', 'experience', 'education', 'major', 'category'];
  const numFields = ['salary_min', 'salary_max', 'no_gender_discrimination', 'is_hot'];
  const jsonFields = ['requirements', 'tags'];

  const updates = [];
  const params = [];

  fields.forEach(f => {
    if (req.body[f] !== undefined) {
      updates.push(`${f} = ?`);
      params.push(req.body[f]);
    }
  });

  numFields.forEach(f => {
    if (req.body[f] !== undefined) {
      updates.push(`${f} = ?`);
      params.push(parseInt(req.body[f]) || 0);
    }
  });

  jsonFields.forEach(f => {
    if (req.body[f] !== undefined) {
      updates.push(`${f} = ?`);
      params.push(JSON.stringify(req.body[f]));
    }
  });

  if (updates.length === 0) return res.status(400).json({ error: '没有要更新的字段' });

  params.push(req.params.id);
  db.prepare(`UPDATE jobs SET ${updates.join(', ')} WHERE id = ?`).run(...params);

  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id);
  res.json(formatJob(job));
});

// DELETE /api/jobs/:id — 删除岗位（admin）
router.delete('/:id', authMiddleware, adminMiddleware, (req, res) => {
  const result = db.prepare('DELETE FROM jobs WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: '岗位不存在' });
  res.json({ message: '已删除' });
});

module.exports = router;
