# 🎯 JD Match · AI 求职辅助平台

AI 驱动的求职辅助平台，帮你分析简历匹配度、推荐岗位、匹配专业。

## 🌐 在线体验

部署后可通过链接直接访问，无需本地运行。详见 [DEPLOY.md](./DEPLOY.md)

## ✨ 功能一览

| 功能 | 说明 |
|:----|:------|
| 🔐 **登录系统** | 用户/管理员双角色，JWT 认证 |
| 📄 **简历上传** | 拖拽/选择 PDF、Word 文件，自动解析提取内容 |
| 🏢 **岗位浏览** | 搜索、分类筛选，查看 50+ 预设岗位详情 |
| 📊 **匹配分析** | AI 分析简历与 JD 匹配度，逐项优化建议 |
| 🎯 **岗位推荐** | 根据技能+专业智能推荐最匹配的岗位 |
| 🎓 **专业匹配** | 输入专业名称，找到最适合的岗位方向 |
| ⚙️ **管理后台** | 管理员管理用户和岗位（增删改） |
| 🔥 **热门标注** | 热门岗位 🔥 醒目标志 |
| ✅ **无歧视** | 每个岗位标注是否有性别歧视 |

## 📸 技术栈

- **前端**: 纯 HTML + CSS + JavaScript（无框架）
- **后端**: Node.js + Express + SQLite
- **认证**: JWT + bcrypt
- **文件解析**: PDF.js / Mammoth.js（浏览器端）
- **AI**: Deepseek API（简历匹配分析）
- **部署**: GitHub Pages (前端) + Render (后端)

## 🚀 快速开始

### 本地运行

```bash
# 1. 安装后端依赖并初始化
cd backend
npm install
node db/seed.js
node server.js

# 2. 在浏览器打开 frontend/index.html
```

### 配置 API Key

在 `frontend/index.html` 配置页填写 Deepseek API Key（用于简历匹配分析）

### 测试账号

| 角色 | 用户名 | 密码 |
|:----|:------|:----|
| 管理员 | admin | admin123 |
| 用户 | testuser | user123 |

## 📁 项目结构

```
jd-resume-platform/
├── frontend/              # 前端静态页面 (GitHub Pages)
│   ├── index.html         # 主入口
│   ├── style.css          # 样式
│   ├── auth.js            # 登录/注册
│   ├── app.js             # 主逻辑
│   ├── utils.js           # 工具 + API 调用
│   └── ai-service.js      # Deepseek API
├── backend/               # 后端 API (Render)
│   ├── server.js          # Express 入口
│   ├── config.js          # 配置
│   ├── db/
│   │   ├── init.js        # 数据库建表
│   │   ├── seed.js        # 种子数据脚本
│   │   └── seed-jobs.json # 54 个预设岗位
│   └── routes/
│       ├── auth.js        # 认证
│       ├── users.js       # 用户管理
│       ├── jobs.js        # 岗位 CRUD + 推荐
│       └── analytics.js   # 热度统计
├── DEPLOY.md              # 部署指南
└── README.md
```

## 📝 许可

MIT
