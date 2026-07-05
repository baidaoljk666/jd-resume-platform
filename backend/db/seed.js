/**
 * 种子数据脚本
 * 运行: node db/seed.js
 */
const db = require('./init');
const bcrypt = require('bcryptjs');
const jobs = require('./seed-jobs.json');

// 清空旧数据
db.exec('DELETE FROM analytics; DELETE FROM jobs; DELETE FROM users;');

// ---------- 创建管理员和测试用户 ----------
const hashedPassword = bcrypt.hashSync('admin123', 10);
db.prepare(`INSERT INTO users (username, password, role) VALUES (?, ?, ?)`).run('admin', hashedPassword, 'admin');

const userPassword = bcrypt.hashSync('user123', 10);
db.prepare(`INSERT INTO users (username, password, role) VALUES (?, ?, ?)`).run('testuser', userPassword, 'user');

console.log('✅ 创建用户: admin / admin123  和  testuser / user123');

// ---------- 插入岗位 ----------
const insertJob = db.prepare(`
  INSERT INTO jobs (title, company, location, description, requirements, salary_min, salary_max, experience, education, major, no_gender_discrimination, is_hot, category, tags)
  VALUES (@title, @company, @location, @description, @requirements, @salary_min, @salary_max, @experience, @education, @major, @no_gender_discrimination, @is_hot, @category, @tags)
`);

const insertMany = db.transaction((items) => {
  for (const job of items) {
    insertJob.run({
      ...job,
      requirements: JSON.stringify(job.requirements || []),
      tags: JSON.stringify(job.tags || []),
    });
  }
});

insertMany(jobs);
console.log(`✅ 导入 ${jobs.length} 个岗位`);

// ---------- 输出统计 ----------
const categories = db.prepare('SELECT category, COUNT(*) as count FROM jobs GROUP BY category').all();
console.log('📊 各分类数量:', categories.map(c => `${c.category}: ${c.count}`).join(', '));
console.log('🎉 种子数据初始化完成！');
