# 部署指南

## 方案：Railway（已配置）

该项目已配置 `railway.json`，可直接部署到 Railway。

### 步骤

1. 推送代码到 GitHub
2. 打开 [railway.app](https://railway.app) → 用 GitHub 登录
3. **New Project** → **Deploy from GitHub repo**
4. 选择 `jd-resume-platform` 仓库
5. Railway 会自动识别 `railway.json`，使用 `backend/` 作为根目录
6. 设置环境变量：

| 变量 | 说明 | 示例 |
|:----|:------|:-----|
| `JWT_SECRET` | JWT 签名密钥（必填） | 任意随机字符串 |
| `PORT` | 端口（Railway 自动分配） | 3001 |

7. 部署完成后 Railway 会生成一个 `*.railway.app` 域名

---

## 方案：Render（手动配置）

### 步骤

1. 打开 [render.com](https://render.com) → 用 GitHub 登录
2. **New +** → **Web Service**
3. 选择仓库，填写：

| 配置 | 值 |
|:----|:----|
| **Root Directory** | `backend` |
| **Build Command** | `npm install` |
| **Start Command** | `node server.js` |

4. 添加环境变量同上
5. 创建即可

---

## 环境变量

| 变量 | 必填 | 说明 |
|:----|:----:|:------|
| `JWT_SECRET` | ✅ | JWT 签名密钥 |
| `PORT` | ❌ | 默认 3001 |

---

## 测试账号（部署后）

| 角色 | 用户名 | 密码 |
|:----|:------|:-----|
| 普通用户 | `testuser` | `user123` |
| HR | `hruser` | `hr123` |
| 管理员 | `admin` | `admin123` |

---

## 注意事项

- **冷启动**: 免费版长时间无访问会休眠，唤醒需 30-60s
- **数据库**: SQLite 存储在服务器磁盘，免费版重启后重置
- **API Key**: 浏览/推荐/专业匹配/本地简历匹配均无需 Key。如要使用 AI 分析，需用户自己在设置页配置 Deepseek API Key
