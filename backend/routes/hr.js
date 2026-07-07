/**
 * HR 路由 — 简历管理、匹配分析（需 hr 或 admin 角色）
 */
const express = require('express');
const db = require('../db/init');
const { authMiddleware, hrAdminMiddleware } = require('../middleware/auth');

const router = express.Router();

/* ============================================
   GET /api/hr/stats — HR 统计
   ============================================ */
router.get('/stats', authMiddleware, hrAdminMiddleware, async (req, res) => {
  try {
    const { user } = req;
    let where = '';
    const params = [];
    if (user.role !== 'admin') {
      where = ' WHERE uploaded_by = ?';
      params.push(user.id);
    }

    const totalResumes = db.prepare(`SELECT COUNT(*) as c FROM hr_resumes${where}`).get(...params).c;
    const matched = db.prepare(`SELECT COUNT(*) as c FROM hr_resumes${where}${where ? ' AND' : ' WHERE'} status='matched'`).get(...params).c;
    const avgRow = db.prepare(`SELECT COALESCE(AVG(match_score),0) as a FROM hr_resumes${where}${where ? ' AND' : ' WHERE'} match_score > 0`).get(...params);
    const avgScore = Math.round(avgRow.a);

    res.json({ totalResumes, matched, avgScore });
  } catch (err) {
    console.error('获取 HR 统计错误:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* ============================================
   GET /api/hr/resumes — 简历列表（支持筛选）
   ============================================ */
router.get('/resumes', authMiddleware, hrAdminMiddleware, async (req, res) => {
  try {
    const { user } = req;
    const { search, education, age_min, age_max, skill, status, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let sql = 'SELECT * FROM hr_resumes WHERE 1=1';
    const params = [];

    // 普通 HR 只看自己上传的
    if (user.role !== 'admin') {
      sql += ' AND uploaded_by = ?';
      params.push(user.id);
    }

    if (search) { sql += ' AND (name LIKE ? OR content LIKE ?)'; const q = `%${search}%`; params.push(q, q); }
    if (education) { sql += ' AND education LIKE ?'; params.push(`%${education}%`); }
    if (age_min) { sql += ' AND age >= ?'; params.push(parseInt(age_min)); }
    if (age_max) { sql += ' AND age <= ?'; params.push(parseInt(age_max)); }
    if (skill) { sql += ' AND skills LIKE ?'; params.push(`%${skill}%`); }
    if (status) { sql += ' AND status = ?'; params.push(status); }

    // 构建 count 查询（复用同样的 WHERE 条件）
    const countSQL = `SELECT COUNT(*) as total FROM hr_resumes ${sql.replace('SELECT * FROM hr_resumes', '')}`;
    const countRow = db.prepare(countSQL).get(...params);
    const total = countRow ? countRow.total : 0;

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const rows = db.prepare(sql).all(...params);
    const parsed = rows.map(r => ({
      ...r,
      skills_list: r.skills ? r.skills.split(',').filter(Boolean) : [],
      parsed: r.parsed_data ? JSON.parse(r.parsed_data) : null,
    }));

    res.json({ total, page: parseInt(page), limit: parseInt(limit), data: parsed });
  } catch (err) {
    console.error('获取简历列表错误:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* ============================================
   POST /api/hr/resumes — 批量导入简历
   ============================================ */
router.post('/resumes', authMiddleware, hrAdminMiddleware, async (req, res) => {
  try {
    const { resumes } = req.body;
    if (!resumes || !Array.isArray(resumes) || resumes.length === 0) {
      return res.status(400).json({ error: '请提供简历数据' });
    }

    const insertStmt = db.prepare(
      `INSERT INTO hr_resumes (filename, content, name, age, education, skills, major, experience, phone, email, status, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    );

    const insertMany = db.transaction((items) => {
      const inserted = [];
      for (const r of items) {
        if (!r.content) continue;
        const result = insertStmt.run(
          r.filename || '未命名简历', r.content, r.name || '', r.age || 0, r.education || '',
          r.skills || '', r.major || '', r.experience || '', r.phone || '', r.email || '',
          req.user.id
        );
        inserted.push({ id: result.lastInsertRowid, filename: r.filename || '未命名简历' });
      }
      return inserted;
    });

    const inserted = insertMany(resumes);
    res.status(201).json({ message: `成功导入 ${inserted.length} 份简历`, data: inserted });
  } catch (err) {
    console.error('导入简历错误:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* ============================================
   GET /api/hr/resumes/:id — 简历详情
   ============================================ */
router.get('/resumes/:id', authMiddleware, hrAdminMiddleware, async (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM hr_resumes WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: '简历不存在' });

    // 权限：HR 只能看自己上传的
    if (req.user.role !== 'admin' && row.uploaded_by !== req.user.id) {
      return res.status(403).json({ error: '无权限查看此简历' });
    }

    row.skills_list = row.skills ? row.skills.split(',').filter(Boolean) : [];
    row.parsed = row.parsed_data ? JSON.parse(row.parsed_data) : null;
    res.json(row);
  } catch (err) {
    console.error('获取简历详情错误:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* ============================================
   DELETE /api/hr/resumes/:id — 删除简历
   ============================================ */
router.delete('/resumes/:id', authMiddleware, hrAdminMiddleware, async (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM hr_resumes WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: '简历不存在' });

    // 权限：HR 只能删自己上传的，admin 可删任意
    if (req.user.role !== 'admin' && row.uploaded_by !== req.user.id) {
      return res.status(403).json({ error: '无权限删除此简历' });
    }

    db.prepare('DELETE FROM hr_resumes WHERE id = ?').run(req.params.id);
    res.json({ message: '简历已删除' });
  } catch (err) {
    console.error('删除简历错误:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

/* ============================================
   POST /api/hr/resumes/:id/analyze — 分析简历匹配指定岗位
   ============================================ */
router.post('/resumes/:id/analyze', authMiddleware, hrAdminMiddleware, async (req, res) => {
  try {
    const { job_id } = req.body;
    if (!job_id) return res.status(400).json({ error: '请指定要匹配的岗位' });

    const resume = db.prepare('SELECT * FROM hr_resumes WHERE id = ?').get(req.params.id);
    if (!resume) return res.status(404).json({ error: '简历不存在' });

    // 权限：HR 只能分析自己的
    if (req.user.role !== 'admin' && resume.uploaded_by !== req.user.id) {
      return res.status(403).json({ error: '无权限分析此简历' });
    }

    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(job_id);
    if (!job) return res.status(404).json({ error: '岗位不存在' });

    const jobReqs = parseJSON(job.requirements, []);
    const resumeSkills = (resume.skills || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

    let score = 0;
    const details = [];

    // 技能匹配（权重 50%）
    if (jobReqs.length > 0 && resumeSkills.length > 0) {
      const matched = jobReqs.filter(jr =>
        resumeSkills.some(rs => rs.includes(jr.toLowerCase()) || jr.toLowerCase().includes(rs))
      );
      const skillScore = Math.round((matched.length / jobReqs.length) * 50);
      score += skillScore;
      details.push({ dimension: '技能匹配', score: skillScore, max: 50, matched: matched.length, total: jobReqs.length });
    } else if (jobReqs.length > 0) {
      details.push({ dimension: '技能匹配', score: 0, max: 50, note: '简历无技能信息' });
    }

    // 学历匹配（权重 20%）
    if (job.education && resume.education) {
      const eduMap = { '不限': 0, '专科': 1, '本科': 2, '硕士': 3, '博士': 4 };
      const jobEdu = Object.keys(eduMap).find(e => job.education.includes(e));
      const resEdu = Object.keys(eduMap).find(e => resume.education.includes(e));
      if (jobEdu && resEdu && eduMap[resEdu] >= eduMap[jobEdu]) {
        score += 20;
        details.push({ dimension: '学历匹配', score: 20, max: 20, note: `${resume.education} ≥ ${job.education}` });
      } else {
        const partial = resEdu ? Math.round((eduMap[resEdu] / Math.max(eduMap[jobEdu] || 1, 1)) * 15) : 2;
        score += partial;
        details.push({ dimension: '学历匹配', score: partial, max: 20, note: `${resume.education || '未知'} vs ${job.education}` });
      }
    } else {
      details.push({ dimension: '学历匹配', score: 10, max: 20, note: '未要求或未填写' });
    }

    // 专业匹配（权重 15%）
    if (job.major && resume.major) {
      const jobMajors = job.major.split(/[/、,]/).map(m => m.trim().toLowerCase());
      if (jobMajors.some(m => m === '不限' || resume.major.toLowerCase().includes(m) || m.includes(resume.major.toLowerCase()))) {
        score += 15;
        details.push({ dimension: '专业匹配', score: 15, max: 15 });
      } else {
        details.push({ dimension: '专业匹配', score: 3, max: 15, note: '专业不完全对口' });
      }
    } else {
      details.push({ dimension: '专业匹配', score: 8, max: 15, note: job.major ? '未提供专业' : '未要求' });
    }

    // 经验匹配（权重 15%）
    if (job.experience && resume.experience) {
      const jobExp = parseInt(job.experience) || 0;
      const resExp = parseInt(resume.experience) || 0;
      const expScore = resExp >= jobExp ? 15 : Math.round((resExp / Math.max(jobExp, 1)) * 15);
      score += expScore;
      details.push({ dimension: '经验匹配', score: expScore, max: 15 });
    } else {
      details.push({ dimension: '经验匹配', score: 8, max: 15, note: job.experience ? '未提供经验' : '未要求' });
    }

    // 更新匹配结果
    db.prepare('UPDATE hr_resumes SET job_id = ?, match_score = ?, status = ? WHERE id = ?')
      .run(job_id, Math.min(score, 100), score >= 60 ? 'matched' : 'pending', req.params.id);

    res.json({
      resume_id: parseInt(req.params.id),
      job_id,
      total_score: Math.min(score, 100),
      details,
      verdict: score >= 80 ? '非常匹配' : score >= 60 ? '比较匹配' : score >= 40 ? '部分匹配' : '差距较大',
    });
  } catch (err) {
    console.error('分析简历错误:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

function parseJSON(str, def) {
  try { return JSON.parse(str); } catch { return def; }
}

module.exports = router;
