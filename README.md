# JD Match · 求职辅助平台

三层角色系统 · 素净蓝风格 · 本地匹配 + AI 可选

## 截图预览

<!-- ===== 在此处添加截图 ===== -->
| 页面 | 截图 |
|:----|:----:|
| 🔐 登录注册 | ![](screenshots/auth.png) |
| 🏢 岗位浏览 | ![](screenshots/jobs.png) |
| 📄 简历匹配 | ![](screenshots/resume.png) |
| 👔 HR 工作台 | ![](screenshots/hr.png) |
| ⚙️ 管理后台 | ![](screenshots/admin.png) |

> 截图放在 `screenshots/` 目录下，文件名对应上表。  
> 示例：`screenshots/auth.png`、`screenshots/jobs.png` 等

## 功能一览

| 功能 | 说明 | 游客 | 用户 | HR | 管理员 |
|:----|:------|:---:|:---:|:--:|:-----:|
| 🔍 岗位浏览 | 搜索、筛选 54 个岗位 | ✅ | ✅ | ✅ | ✅ |
| 📄 简历匹配 | JD 与简历匹配分析（本地/AI） | ❌ | ✅ | ✅ | ✅ |
| 🎯 岗位推荐 | 按技能+专业推荐岗位 | ❌ | ✅ | ✅ | ✅ |
| 🎓 专业匹配 | 输入专业查找适合岗位 | ❌ | ✅ | ✅ | ✅ |
| 👔 HR 工作台 | 简历管理、批量匹配 | ❌ | ❌ | ✅ | ✅ |
| ⚙️ 管理后台 | 用户/岗位/浏览分析 | ❌ | ❌ | ❌ | ✅ |

## 技术栈

- **前端**: 纯 HTML + CSS + JavaScript（无框架）
- **后端**: Node.js + Express + SQLite (better-sqlite3)
- **认证**: JWT + bcrypt（三层角色）
- **风格**: 素净蓝（卡片深色强调 + Lucide 线条图标）
- **匹配**: 本地规则引擎（也可选配 Deepseek API）
- **部署**: Railway / Render

## 快速开始

```bash
cd backend
npm install
node server.js
```

访问 http://localhost:3001

### 测试账号

| 角色 | 用户名 | 密码 |
|:----|:------|:-----|
| 👤 普通用户 | `testuser` | `user123` |
| 👔 HR | `hruser` | `hr123` |
| ⚙️ 管理员 | `admin` | `admin123` |

> 注册时可选「求职者」或「HR/招聘方」身份

### 离线版（无需后端）

项目同级目录下有 `jd-match-local/`，双击 `index.html` 即可使用：
- 纯本地匹配，不需要 API Key
- 54个岗位内置，数据存浏览器
- 同上三层角色系统

## 项目结构

```
jd-resume-platform/
├── frontend/               # 前端页面
│   ├── index.html          # 主入口（素净蓝风格）
│   ├── style.css           # 卡片深色强调样式
│   ├── app.js              # 主逻辑（HR/管理/匹配）
│   ├── auth.js             # 登录/注册
│   ├── utils.js            # 工具函数 + API 封装
│   └── ai-service.js       # Deepseek API（可选）
├── backend/                # 后端 API
│   ├── server.js           # Express 入口
│   ├── config.js           # 配置
│   ├── middleware/
│   │   └── auth.js         # JWT 认证中间件
│   ├── db/
│   │   ├── init.js         # 建表 + 种子数据
│   │   └── seed-jobs.json  # 54 个预设岗位
│   └── routes/
│       ├── auth.js         # 认证（支持角色注册）
│       ├── users.js        # 用户管理
│       ├── jobs.js         # 岗位 CRUD + 推荐
│       ├── hr.js           # HR 工作台 API
│       └── analytics.js    # 浏览统计 + 自动热门
├── DEPLOY.md
└── README.md
```

## 匹配引擎

### 本地模式（默认，无需 API Key）
纯规则匹配：技能关键词重叠度 + 学历等级对比 + 经验年数 + 专业匹配度

### AI 模式（可选）
在设置中配置 Deepseek API Key 后，点击「开始分析」使用 AI 分析

## 管理后台

管理员登录后可见：
- **概览**: 岗位数、浏览总数、热门标记、用户数、HR简历数
- **浏览排行**: Top 10 岗位浏览/搜索数据
- **用户管理**: 查看所有用户及角色
- **岗位管理**: 查看浏览数据、手动标记/取消热门
- **自动更新热门**: 按浏览数据自动标记前 10 名为热门

## 许可

MIT
