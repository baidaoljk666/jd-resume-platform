/**
 * 后端配置
 */
module.exports = {
  port: process.env.PORT || 3001,
  jwtSecret: process.env.JWT_SECRET || 'jd-match-secret-key-2024',
  jwtExpiresIn: '7d',
  dbPath: process.env.DB_PATH || 'data.db',
};
