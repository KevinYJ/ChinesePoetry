# 🏮 中国古诗词学习平台

一款面向家庭的中国古诗词学习应用，支持多用户（家长 + 子账号）、间隔重复记忆（SRS）、TTS 朗诵与跟读录音，并内置了一个由 Gemini AI 驱动的独立增强版应用「墨韵诗华」。

---

## 目录

- [项目概览](#项目概览)
- [功能特性](#功能特性)
- [技术架构](#技术架构)
- [目录结构](#目录结构)
- [快速开始](#快速开始)
- [环境变量](#环境变量)
- [API 文档](#api-文档)
- [部署](#部署)
- [路线图](#路线图)
- [数据来源](#数据来源)

---

## 项目概览

| 子项目 | 说明 |
|--------|------|
| `backend/` | Node.js + Express + SQLite REST API |
| `frontend/` | React 19 主站，对接上述 API |
| `App/墨韵诗华-(ink-&-verse)/` | 独立 React + Gemini AI 应用（AI 解析、意境配图、虚拟诗人对话） |
| `TimeFlow_W/` | 番茄钟 + 任务管理原型（独立 side project） |

---

## 功能特性

### 学习与记忆
- **间隔重复（SRS）** 复习调度，提交 grade 后自动更新下次复习时间
- **智能推荐**诗词，结合 SRS 状态与随机采样
- 诗词分页、关键词搜索、按朝代筛选

### 多媒体
- TTS 朗诵与自定义音频播放（顺序 / 随机，配合 `audioSettings`）
- **跟读录音**（`AudioRecorder`）

### 家庭账号
- 家长注册 / 登录，每位家长最多创建 **3 个**子账号
- 子账号独立学习进度与偏好
- 家长端统计子账号学习数量

### 游戏化
- **成就系统**（`AchievementsModal` + `achievements.ts`）
- 已完成 / 待完成进度可视化

### 墨韵诗华（Gemini 版）
- AI 诗词解析与赏析
- 流式虚拟诗人对话
- AI 意境配图生成
- 搜索诗词并自动调用 Gemini

---

## 技术架构

```
┌───────────────────────────────────────────────────────────┐
│  Browser / Mobile                                         │
│  frontend/ (React 19 + Vite 7)  ←──nginx反代──→  /api/   │
└────────────────────────┬──────────────────────────────────┘
                         │ HTTP REST
┌────────────────────────▼──────────────────────────────────┐
│  backend/ (Node.js + Express 5 + TypeScript)              │
│  SQLite (sqlite3)  ·  pinyin-pro  ·  SRS 算法             │
└───────────────────────────────────────────────────────────┘
```

**主要依赖**

| 层 | 主要技术 |
|----|----------|
| 后端 | Node.js · Express 5 · TypeScript · SQLite · pinyin-pro |
| 前端 | React 19 · Vite 7 · TypeScript · framer-motion · lucide-react |
| AI 版 | React 19 · Vite 6 · `@google/genai` (Gemini) |
| 容器 | Docker · Nginx · docker-compose |
| CI/CD | GitHub Actions → Railway |

---

## 目录结构

```
ChinesePoetry/
├── backend/                    # Express API + SQLite
│   ├── src/
│   │   ├── server.ts           # 路由入口
│   │   ├── db.ts               # 数据库初始化与查询
│   │   ├── types.ts
│   │   ├── migrate.ts
│   │   ├── utils/
│   │   │   ├── srs.ts          # 间隔重复算法
│   │   │   ├── recommender.ts  # 推荐算法
│   │   │   └── auth.ts
│   │   └── scripts/            # 数据导入 / 清库脚本
│   └── Dockerfile
├── frontend/                   # React 主站
│   ├── src/
│   │   ├── App.tsx
│   │   ├── api/client.ts       # REST 客户端
│   │   ├── context/AppContext.tsx
│   │   ├── components/         # Dashboard · PoemList · PoemDetail 等
│   │   ├── data/               # poems.json · achievements.ts
│   │   └── utils/              # srs.ts · recommender.ts
│   ├── nginx.conf
│   └── Dockerfile
├── App/
│   └── 墨韵诗华-(ink-&-verse)/ # Gemini AI 独立应用
├── TimeFlow_W/                 # 番茄钟 side project（与诗词无关）
├── .github/workflows/deploy.yml
├── docker-compose.yml
├── railway.json
├── render.yaml
├── DEPLOYMENT.md               # 详细部署文档
└── ROADMAP.md
```

---

## 快速开始

### 前置要求

- Node.js >= 18
- npm >= 9
- Docker（可选，用于容器化部署）

### 本地开发（后端）

```bash
cd backend
npm install
# 首次运行会自动创建 SQLite 数据库
npm run dev
# 后端默认监听 http://localhost:3000
```

### 本地开发（前端）

```bash
cd frontend
npm install
npm run dev
# 前端默认监听 http://localhost:5173
```

> 前端开发模式下，`api/client.ts` 中的 `API_BASE` 默认为 `http://localhost:3000/api`。
> 生产容器内由 Nginx 反向代理 `/api/` → `backend:3000`，无需额外配置。

### Docker Compose（推荐）

```bash
docker-compose up --build
# frontend → http://localhost:80
# backend  → http://localhost:3000
```

SQLite 数据持久化在 Docker 命名卷 `sqlite_data`（容器路径 `/app/data/database.sqlite`）。

### 墨韵诗华（Gemini 版）

```bash
cd "App/墨韵诗华-(ink-&-verse)"
npm install
# 创建 .env.local，填入 GEMINI_API_KEY
echo "GEMINI_API_KEY=your_key_here" > .env.local
npm run dev
```

> 注意：代码内部使用 `process.env.API_KEY` 读取密钥，确保 `.env.local` 中的变量名与构建工具配置一致。

---

## 环境变量

### 后端

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | `3000` | 监听端口 |
| `DB_PATH` | `./data/database.sqlite` | SQLite 数据库路径，**容器内务必挂载持久卷** |

### 前端（构建时注入）

| 变量 | 说明 |
|------|------|
| `VITE_API_URL` | 生产/独立部署时后端 API 地址，如 `https://your-backend.railway.app` |

### 墨韵诗华

| 变量 | 说明 |
|------|------|
| `GEMINI_API_KEY` / `API_KEY` | Google AI Studio API 密钥 |

---

## API 文档

所有接口前缀 `/api`，后端默认端口 `3000`。

### 健康检查

```
GET /health
```

### 诗词

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/poems` | 分页列表；查询参数：`page`、`limit`、`q`（搜索）、`dynasty`（朝代） |
| GET | `/api/poems/batch` | 批量获取，`ids` 参数为逗号分隔的 id 列表 |

### 用户与认证

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/register` | 家长注册 |
| POST | `/api/login` | 登录 |
| GET | `/api/users` | 用户列表（脱敏） |

### 子账号

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/user/:parentId/children` | 创建子账号（每位家长最多 3 个） |
| GET | `/api/user/:parentId/children` | 子账号列表（含学习统计） |
| DELETE | `/api/user/:parentId/children/:childId` | 删除子账号及相关数据 |

### 用户状态与偏好

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/user/:userId/state` | 学习进度 + 偏好 |
| PATCH | `/api/user/:userId` | 更新头像、昵称 |
| POST | `/api/user/:userId/preferences` | 更新偏好（含 `audioSettings`） |
| POST | `/api/user/:userId/likes` | 切换收藏某首诗 |
| POST | `/api/user/:userId/review` | 提交复习 grade（SRS） |
| GET | `/api/user/:userId/recommendations` | 获取推荐诗词列表 |

---

## 部署

项目支持多种部署方式，详见 [DEPLOYMENT.md](./DEPLOYMENT.md)。

| 平台 | 方式 |
|------|------|
| **Docker Compose** | `docker-compose up --build` |
| **Railway** | GitHub 推送自动触发（`.github/workflows/deploy.yml`），配置 `RAILWAY_TOKEN` 和 `RAILWAY_PROJECT_ID` |
| **Render** | 使用根目录 `render.yaml` Blueprint 一键部署，支持持久磁盘 |
| **阿里云 / AWS** | 见 `DEPLOYMENT.md` 中 Kubernetes / ECS / Lightsail 说明 |

**⚠️ 重要提醒**
- SQLite 数据库**必须挂载持久卷**，否则容器重启后数据丢失
- `railway.json` 中 `dockerfilePath` 指向 `docker-compose.yml`，若 Railway 不支持，请参考 `DEPLOYMENT.md` 手动配置两套服务

---

## 路线图

详见 [ROADMAP.md](./ROADMAP.md)，主要待办方向：

- [ ] 背景音乐
- [ ] 深色模式 / PWA
- [ ] 扩充诗词库与 AI 赏析
- [ ] 等级系统、排行榜
- [ ] 艾宾浩斯自适应复习调度
- [ ] 字帖 PDF 导出
- [ ] React Native / Flutter 原生 App
- [ ] 家长统计图表与内容管控
- [ ] 社区 / 家庭共享功能

---

## 数据来源

本项目诗词数据来源于开源数据库 **[chinese-poetry/chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)**。

该数据库是目前最全的中华古典文集数据库，包含：

- 约 **5.5 万首**唐诗
- 约 **26 万首**宋诗
- 约 **2.1 万首**宋词
- 五代诗词、元曲、诗经、楚辞、四书五经、蒙学等

数据以 JSON 格式分发，遵循 **MIT 许可证**。感谢原作者及所有贡献者的整理与维护。

---

## 许可证

本项目仅供学习与个人使用。诗词数据版权归 [chinese-poetry/chinese-poetry](https://github.com/chinese-poetry/chinese-poetry) 原作者所有，遵循 MIT 许可证。
