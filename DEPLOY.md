# 🚀 部署指南 — 让别人也能访问

## 方案：GitHub + Render（全免费）

因为你的项目有后端（Node.js + 数据库），不能只放 GitHub Pages。需要用 **Render** 托管后端，前端由后端一并托管。

---

## 第一步：推送到 GitHub

```bash
# 1. 在 GitHub 上新建一个仓库（空的，不要勾选 README）

# 2. 在项目目录下执行：
cd "C:\Users\jkliang\Desktop\小项目\jd-resume-platform"

git init
git add .
git commit -m "初始化 JD Match 求职平台"

# 3. 关联你的仓库并推送
git remote add origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

> 💡 **不会命令行？** 也可以用 GitHub Desktop 或者直接把文件夹拖到 [github.com](https://github.com) 上传。

---

## 第二步：部署到 Render

1. 打开 [render.com](https://render.com) → 用 GitHub 登录
2. 点 **New +** → **Web Service**
3. 连接 GitHub → 选择你刚推送的仓库
4. 填写以下配置：

| 配置项 | 填写内容 |
|:------|:---------|
| **Name** | `jd-match`（或者你喜欢的名字） |
| **Root Directory** | `backend` ⬅️ 关键！ |
| **Region** | 选离你近的（Singapore 或 Frankfurt） |
| **Branch** | `main` |
| **Build Command** | `npm install` |
| **Start Command** | `node server.js` |
| **Plan** | **Free** ✅ |

5. 点 **Create Web Service**
6. 等待 2-3 分钟部署完成
7. 部署成功后，你会得到一个网址：
   ```
   https://jd-match.onrender.com   ← 这就是你的网站！
   ```

---

## 第三步：把链接给别人

把 Render 给你的网址直接分享给别人就行了，打开就是完整的登录页面。

> 测试账号：**admin / admin123**

---

## ⚠️ 注意事项

| 问题 | 说明 |
|:----|:------|
| **冷启动延迟** | Render 免费版 15 分钟没人访问会休眠，下次打开要等 30-60 秒唤醒 |
| **数据库重置** | 免费版的 SQLite 数据在重启后会丢失，会重新加载 54 个默认岗位 |
| **是否需要 API Key** | 浏览岗位、推荐、专业匹配 **不需要** API Key。只有「AI 简历分析」需要用户自己配置 Deepseek Key |

---

## 常见问题

### Q: 打开页面显示 "Application Error"？
A: 去 Render Dashboard → 点你的服务 → 看 **Logs** 找具体错误，截图发给我

### Q: 想用自己的域名？
A: Render 免费版支持自定义域名，在 Settings → Custom Domain 设置

### Q: 数据能持久保存吗？
A: 升级到 Render 的 Starter 计划（$7/月）或用 Supabase 免费数据库替代 SQLite
