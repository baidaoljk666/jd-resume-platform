/**
 * 数据库初始化 - 建表
 */
const Database = require('better-sqlite3');
const path = require('path');
const config = require('../config');

const dbPath = path.resolve(__dirname, config.dbPath);
const db = new Database(dbPath);

// 启用 WAL 模式（性能优化）
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ---------- 建表 ----------
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    company TEXT,
    location TEXT,
    description TEXT,
    requirements TEXT,
    salary_min INTEGER,
    salary_max INTEGER,
    experience TEXT,
    education TEXT,
    major TEXT,
    no_gender_discrimination INTEGER DEFAULT 0,
    is_hot INTEGER DEFAULT 0,
    category TEXT,
    tags TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS analytics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id INTEGER REFERENCES jobs(id),
    action_type TEXT,
    visitor_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS hr_resumes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT,
    content TEXT,
    name TEXT DEFAULT '',
    age INTEGER DEFAULT 0,
    education TEXT DEFAULT '',
    skills TEXT DEFAULT '',
    major TEXT DEFAULT '',
    experience TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',
    status TEXT DEFAULT 'pending',
    match_score INTEGER DEFAULT 0,
    job_id INTEGER,
    parsed_data TEXT,
    uploaded_by INTEGER REFERENCES users(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs(category);
  CREATE INDEX IF NOT EXISTS idx_jobs_title ON jobs(title);
  CREATE INDEX IF NOT EXISTS idx_analytics_job ON analytics(job_id);
  CREATE INDEX IF NOT EXISTS idx_hr_resumes_status ON hr_resumes(status);
  CREATE INDEX IF NOT EXISTS idx_hr_resumes_uploaded ON hr_resumes(uploaded_by);
`);

console.log('✅ 数据库表初始化完成');

// ---------- 自动填充种子数据（首次运行时） ----------
const jobCount = db.prepare('SELECT COUNT(*) as c FROM jobs').get().c;
if (jobCount === 0) {
  console.log('📦 首次运行，自动填充种子数据...');
  const bcrypt = require('bcryptjs');
  const jobs = require('./seed-jobs.json');

  // 创建管理员和测试用户
  db.prepare(`INSERT INTO users (username, password, role) VALUES (?, ?, ?)`).run('admin', bcrypt.hashSync('admin123', 10), 'admin');
  db.prepare(`INSERT INTO users (username, password, role) VALUES (?, ?, ?)`).run('testuser', bcrypt.hashSync('user123', 10), 'user');
  db.prepare(`INSERT INTO users (username, password, role) VALUES (?, ?, ?)`).run('hruser', bcrypt.hashSync('hr123', 10), 'hr');
  console.log('✅ 创建用户: admin / admin123, testuser / user123, hruser / hr123');

  // 插入岗位
  const insertJob = db.prepare(`
    INSERT INTO jobs (title, company, location, description, requirements, salary_min, salary_max, experience, education, major, no_gender_discrimination, is_hot, category, tags)
    VALUES (@title, @company, @location, @description, @requirements, @salary_min, @salary_max, @experience, @education, @major, @no_gender_discrimination, @is_hot, @category, @tags)
  `);
  const insertMany = db.transaction((items) => {
    for (const job of items) {
      insertJob.run({ ...job, requirements: JSON.stringify(job.requirements || []), tags: JSON.stringify(job.tags || []) });
    }
  });
  insertMany(jobs);
  console.log(`✅ 导入 ${jobs.length} 个岗位`);
}

module.exports = db;
