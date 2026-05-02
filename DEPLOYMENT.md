# 云端部署完整指南 / Cloud Deployment Guide

本指南提供多个云平台的详细部署步骤,帮助您将中国诗词应用部署到生产环境。

## 📋 目录

1. [快速开始 - Railway (推荐)](#1-railway-部署推荐)
2. [Render 部署](#2-render-部署)
3. [阿里云部署](#3-阿里云部署)
4. [AWS 部署](#4-aws-部署)
5. [故障排查](#故障排查)

---

## 前置要求

- Git 仓库 (GitHub/GitLab/Bitbucket)
- Docker 基础知识
- 云平台账号

---

## 1. Railway 部署(推荐)

**优势**: 最简单、自动化程度高、免费额度充足、支持 Docker Compose

### 步骤 1: 准备代码

确保项目已推送到 Git 仓库。

### 步骤 2: 创建 Railway 项目

1. 访问 [Railway.app](https://railway.app)
2. 点击 "New Project" → "Deploy from GitHub repo"
3. 选择您的仓库

### 步骤 3: 配置服务

Railway 会自动检测 `docker-compose.yml`,创建两个服务:

**Backend 服务配置:**
- 环境变量:
  ```
  PORT=3000
  DB_PATH=/app/data/database.sqlite
  ```
- 添加持久化存储卷:
  - Mount Path: `/app/data`
  - 大小: 1GB (根据需要调整)

**Frontend 服务配置:**
- 环境变量:
  ```
  VITE_API_URL=https://your-backend-url.railway.app
  ```
- 公开端口: 80

### 步骤 4: 部署

1. Railway 会自动构建和部署
2. 获取 Backend URL (例如: `https://backend-production-xxxx.railway.app`)
3. 更新 Frontend 的 `VITE_API_URL` 环境变量
4. 重新部署 Frontend

### 步骤 5: 配置自定义域名(可选)

在 Railway 项目设置中添加自定义域名。

---

## 2. Render 部署

**优势**: 免费层可用、简单易用

### 步骤 1: 创建 Blueprint

项目已包含 `render.yaml` 配置文件。

### 步骤 2: 连接仓库

1. 访问 [Render Dashboard](https://dashboard.render.com)
2. 点击 "New" → "Blueprint"
3. 连接 GitHub 仓库
4. Render 会自动检测 `render.yaml`

### 步骤 3: 配置环境变量

**Backend:**
```
PORT=3000
DB_PATH=/data/database.sqlite
```

**Frontend:**
```
VITE_API_URL=https://your-backend.onrender.com
```

### 步骤 4: 添加持久化磁盘

1. 进入 Backend 服务设置
2. 添加 Disk:
   - Name: `sqlite-data`
   - Mount Path: `/data`
   - Size: 1GB

### 步骤 5: 部署

Render 会自动构建和部署两个服务。

**注意**: 免费层服务在不活动时会休眠,首次访问可能需要等待 30-60 秒。

---

## 3. 阿里云部署

**优势**: 国内访问速度快、稳定性高

### 方案 A: 容器服务 ACK (推荐)

#### 步骤 1: 创建 ACK 集群

1. 登录阿里云控制台
2. 进入 "容器服务 Kubernetes 版"
3. 创建托管版 Kubernetes 集群

#### 步骤 2: 配置容器镜像服务

1. 进入 "容器镜像服务"
2. 创建命名空间: `chinese-poetry`
3. 创建镜像仓库:
   - `chinese-poetry/backend`
   - `chinese-poetry/frontend`

#### 步骤 3: 构建并推送镜像

```bash
# 登录阿里云镜像仓库
docker login --username=your-username registry.cn-hangzhou.aliyuncs.com

# 构建并推送 Backend
cd backend
docker build -t registry.cn-hangzhou.aliyuncs.com/chinese-poetry/backend:latest .
docker push registry.cn-hangzhou.aliyuncs.com/chinese-poetry/backend:latest

# 构建并推送 Frontend
cd ../frontend
docker build -t registry.cn-hangzhou.aliyuncs.com/chinese-poetry/frontend:latest .
docker push registry.cn-hangzhou.aliyuncs.com/chinese-poetry/frontend:latest
```

#### 步骤 4: 创建 Kubernetes 部署

创建 `k8s-deployment.yaml`:

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: sqlite-pvc
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend
spec:
  replicas: 1
  selector:
    matchLabels:
      app: backend
  template:
    metadata:
      labels:
        app: backend
    spec:
      containers:
      - name: backend
        image: registry.cn-hangzhou.aliyuncs.com/chinese-poetry/backend:latest
        ports:
        - containerPort: 3000
        env:
        - name: PORT
          value: "3000"
        - name: DB_PATH
          value: "/app/data/database.sqlite"
        volumeMounts:
        - name: sqlite-storage
          mountPath: /app/data
      volumes:
      - name: sqlite-storage
        persistentVolumeClaim:
          claimName: sqlite-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: backend
spec:
  selector:
    app: backend
  ports:
  - port: 3000
    targetPort: 3000
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend
spec:
  replicas: 2
  selector:
    matchLabels:
      app: frontend
  template:
    metadata:
      labels:
        app: frontend
    spec:
      containers:
      - name: frontend
        image: registry.cn-hangzhou.aliyuncs.com/chinese-poetry/frontend:latest
        ports:
        - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: frontend
spec:
  type: LoadBalancer
  selector:
    app: frontend
  ports:
  - port: 80
    targetPort: 80
```

#### 步骤 5: 部署到 ACK

```bash
kubectl apply -f k8s-deployment.yaml
kubectl get services  # 获取 LoadBalancer IP
```

### 方案 B: ECS + Docker Compose (简单方案)

#### 步骤 1: 创建 ECS 实例

1. 选择配置: 2核4G (最低配置)
2. 操作系统: Ubuntu 22.04
3. 开放端口: 80, 443, 3000

#### 步骤 2: 安装 Docker

```bash
# SSH 连接到 ECS
ssh root@your-ecs-ip

# 安装 Docker
curl -fsSL https://get.docker.com | sh
sudo systemctl start docker
sudo systemctl enable docker

# 安装 Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

#### 步骤 3: 部署应用

```bash
# 克隆代码
git clone https://github.com/your-username/Antigravity.git
cd Antigravity

# 启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f
```

#### 步骤 4: 配置 Nginx 反向代理(可选)

安装 Nginx 并配置 HTTPS:

```bash
sudo apt install nginx certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

## 4. AWS 部署

**优势**: 企业级、功能全面、全球覆盖

### 方案 A: ECS Fargate (推荐)

#### 步骤 1: 创建 ECR 仓库

```bash
# 安装 AWS CLI
aws configure

# 创建 ECR 仓库
aws ecr create-repository --repository-name chinese-poetry/backend
aws ecr create-repository --repository-name chinese-poetry/frontend

# 登录 ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com
```

#### 步骤 2: 构建并推送镜像

```bash
# Backend
cd backend
docker build -t YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/chinese-poetry/backend:latest .
docker push YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/chinese-poetry/backend:latest

# Frontend
cd ../frontend
docker build -t YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/chinese-poetry/frontend:latest .
docker push YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/chinese-poetry/frontend:latest
```

#### 步骤 3: 创建 EFS 文件系统(用于 SQLite)

1. 进入 AWS EFS 控制台
2. 创建文件系统
3. 配置安全组,允许 NFS 访问(端口 2049)

#### 步骤 4: 创建 ECS 集群

1. 进入 ECS 控制台
2. 创建集群(Fargate 类型)
3. 创建任务定义:

**Backend 任务定义:**
```json
{
  "family": "chinese-poetry-backend",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "256",
  "memory": "512",
  "containerDefinitions": [
    {
      "name": "backend",
      "image": "YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/chinese-poetry/backend:latest",
      "portMappings": [
        {
          "containerPort": 3000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "PORT",
          "value": "3000"
        },
        {
          "name": "DB_PATH",
          "value": "/app/data/database.sqlite"
        }
      ],
      "mountPoints": [
        {
          "sourceVolume": "efs-storage",
          "containerPath": "/app/data"
        }
      ]
    }
  ],
  "volumes": [
    {
      "name": "efs-storage",
      "efsVolumeConfiguration": {
        "fileSystemId": "fs-xxxxxxxx",
        "transitEncryption": "ENABLED"
      }
    }
  ]
}
```

#### 步骤 5: 创建 Application Load Balancer

1. 创建 ALB
2. 配置目标组:
   - Backend: 端口 3000
   - Frontend: 端口 80
3. 配置监听器规则

#### 步骤 6: 创建服务

1. 创建 Backend 服务(1个任务)
2. 创建 Frontend 服务(2个任务)
3. 关联 ALB

### 方案 B: Lightsail (简单方案)

1. 创建 Lightsail 容器服务
2. 推送镜像到 Lightsail
3. 配置部署

```bash
# 安装 Lightsail 插件
aws lightsail push-container-image --service-name chinese-poetry --label backend --image backend:latest
aws lightsail push-container-image --service-name chinese-poetry --label frontend --image frontend:latest

# 创建部署
aws lightsail create-container-service-deployment --service-name chinese-poetry --containers file://containers.json
```

---

## 环境变量配置总结

### Backend 环境变量

| 变量名 | 说明 | 示例值 |
|--------|------|--------|
| `PORT` | 服务端口 | `3000` |
| `DB_PATH` | SQLite 数据库路径 | `/app/data/database.sqlite` |

### Frontend 环境变量

| 变量名 | 说明 | 示例值 |
|--------|------|--------|
| `VITE_API_URL` | Backend API 地址 | `https://api.example.com` |

---

## 故障排查

### 问题 1: 容器启动失败

**检查日志:**
```bash
# Docker Compose
docker-compose logs backend
docker-compose logs frontend

# Railway
railway logs

# Kubernetes
kubectl logs deployment/backend
```

### 问题 2: 数据库文件丢失

**原因**: 未配置持久化存储卷

**解决方案**:
- Railway: 添加 Volume
- Render: 添加 Disk
- K8s: 配置 PersistentVolumeClaim
- AWS ECS: 使用 EFS

### 问题 3: Frontend 无法连接 Backend

**检查:**
1. `VITE_API_URL` 环境变量是否正确
2. Backend 服务是否正常运行
3. CORS 配置是否正确
4. 网络安全组/防火墙规则

**调试:**
```bash
# 测试 Backend API
curl https://your-backend-url/api/poems?limit=1

# 检查 Frontend 环境变量
docker exec frontend env | grep VITE
```

### 问题 4: CORS 错误

**解决方案**: 更新 Backend CORS 配置

```typescript
// backend/src/server.ts
app.use(cors({
  origin: ['https://your-frontend-domain.com', 'http://localhost:5173'],
  credentials: true
}));
```

### 问题 5: 构建失败

**常见原因:**
- Node.js 版本不匹配
- 依赖安装失败
- TypeScript 编译错误

**解决方案:**
```bash
# 清理缓存
npm cache clean --force
rm -rf node_modules package-lock.json
npm install

# 本地测试构建
docker build -t test-backend ./backend
docker build -t test-frontend ./frontend
```

---

## 性能优化建议

### 1. 数据库优化

考虑从 SQLite 迁移到 PostgreSQL:
- Railway: 内置 PostgreSQL 插件
- Render: 提供托管 PostgreSQL
- AWS: RDS PostgreSQL
- 阿里云: RDS PostgreSQL

### 2. CDN 加速

- 使用 Cloudflare CDN
- AWS CloudFront
- 阿里云 CDN

### 3. 缓存策略

- 添加 Redis 缓存
- 配置 Nginx 静态资源缓存

### 4. 监控和日志

- Railway: 内置监控
- AWS: CloudWatch
- 阿里云: 云监控
- 第三方: Sentry, Datadog

---

## 成本估算

### Railway (推荐新手)
- 免费额度: $5/月
- 预计成本: $0-10/月

### Render
- 免费层: 可用但有限制
- 付费层: $7/月起

### 阿里云 ECS
- 最低配置: ¥50-100/月
- 推荐配置: ¥200-500/月

### AWS Lightsail
- 最低配置: $5/月
- 推荐配置: $20-40/月

---

## 下一步

1. **选择云平台**: 根据您的需求和预算选择合适的平台
2. **准备数据**: 确保诗词数据已导入数据库
3. **测试部署**: 先在测试环境验证
4. **监控运行**: 配置监控和告警
5. **备份数据**: 定期备份 SQLite 数据库

---

## 需要帮助?

如果遇到问题,请检查:
1. 本文档的故障排查部分
2. 云平台官方文档
3. 项目 GitHub Issues

祝部署顺利! 🚀
