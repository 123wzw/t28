# Apollo Federation Subgraph Management Platform

Apollo Federation 子服务管理平台，用于集中管理 GraphQL 联邦架构下的多个子服务（Subgraphs）。

## 功能特性

1. **Web UI 子服务管理**：可视化展示所有子服务的 Schema SDL、版本、运行状态
2. **环境一键切换**：开发/测试/生产三环境切换，切换后动态更新 GraphQL Gateway 路由
3. **REST API 接口**：完整的后端 REST API 供 UI 调用
4. **版本历史追踪**：支持 Schema 版本历史查看与差异对比
5. **数据库持久化**：使用 PostgreSQL 记录版本信息（开发环境使用 SQLite）

## 技术栈

### 前端
- React 18 + TypeScript
- Vite
- TailwindCSS 3
- Zustand (状态管理)
- React Router
- Lucide React (图标)
- React Diff Viewer (版本对比)
- Prism.js (代码高亮)

### 后端
- Express 4 + TypeScript
- Prisma ORM
- SQLite (开发) / PostgreSQL (生产)
- Axios

## 项目结构

```
├── api/                     # 后端代码
│   ├── lib/
│   │   └── prisma.ts       # Prisma 客户端
│   ├── routes/              # API 路由
│   │   ├── auth.ts
│   │   ├── dashboard.ts
│   │   ├── environments.ts
│   │   ├── history.ts
│   │   └── subgraphs.ts
│   ├── app.ts              # Express 应用
│   ├── seed.ts             # 数据库种子数据
│   └── server.ts           # 服务器入口
├── generated/
│   └── prisma/             # Prisma 客户端生成目录
├── prisma/
│   ├── schema.prisma       # Prisma 数据模型
│   └── migrations/         # 数据库迁移
├── src/                     # 前端代码
│   ├── api/
│   │   └── client.ts       # Axios 客户端
│   ├── components/          # React 组件
│   ├── hooks/               # 自定义 Hooks
│   ├── lib/                 # 工具函数
│   ├── pages/               # 页面组件
│   ├── store/               # Zustand 状态管理
│   └── ...
├── package.json
├── tsconfig.json
└── tailwind.config.js
```

## 快速开始

### 安装依赖

```bash
npm install
```

### 数据库初始化

开发环境默认使用 SQLite：

```bash
# 数据库迁移
npx prisma migrate dev

# 填充种子数据
npx tsx api/seed.ts
```

### 切换到 PostgreSQL

1. 在 `.env` 中修改 `DATABASE_URL`：

```env
DATABASE_URL="postgresql://username:password@localhost:5432/apollo_management?schema=public"
```

2. 修改 `prisma/schema.prisma`：

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

3. 重新生成客户端并迁移：

```bash
npx prisma generate
npx prisma migrate dev
npx tsx api/seed.ts
```

### 启动开发服务器

```bash
npm run dev
```

- 前端: http://localhost:5178/ (或其他可用端口)
- 后端 API: http://localhost:3001

## API 接口

### 环境管理

- `GET /api/environments` - 获取所有环境列表
- `POST /api/environments/switch` - 切换环境
  ```json
  { "target": "development" | "testing" | "production" }
  ```

### 子服务管理

- `GET /api/subgraphs?environment={env}` - 获取指定环境的子服务列表
- `GET /api/subgraphs/:id` - 获取子服务详情
- `POST /api/subgraphs/:id/refresh` - 刷新子服务 Schema

### 版本历史

- `GET /api/history?subgraphId={id}&limit={n}` - 获取版本历史
- `GET /api/history/compare?from={versionId}&to={versionId}` - 版本对比

### 仪表盘

- `GET /api/dashboard` - 获取仪表盘统计数据

## 功能页面

### 1. 仪表盘 (`/`)
- 当前环境概览
- 子服务状态统计（总数/健康/警告/异常）
- 最近变更记录列表

### 2. 子图管理 (`/subgraphs`)
- 子服务列表卡片网格
- 搜索和状态筛选
- Schema SDL 详情抽屉
- Schema 刷新功能

### 3. 环境切换 (`/environment`)
- 开发/测试/生产三环境卡片
- 当前环境脉冲光效高亮
- 切换前确认对话框

### 4. 版本历史 (`/history`)
- 左侧子图选择列表
- 版本时间线展示
- 双版本 Schema 差异对比

## 数据模型

- **Environment**：环境（开发/测试/生产）
- **SubgraphConfig**：子服务配置
- **SchemaVersion**：Schema 版本记录
- **ChangeRecord**：变更记录

## 设计风格

- 深空灰暗色主题
- 电光蓝主色调
- JetBrains Mono 等宽字体展示代码
- 卡片式布局 + 微妙交互动效
