## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        UI["React Web UI<br/>Vite + TailwindCSS"]
    end

    subgraph "后端层"
        API["Express REST API"]
        GW["Gateway Controller<br/>Apollo Router 配置管理"]
    end

    subgraph "数据层"
        PG["PostgreSQL<br/>版本信息 & 子服务注册"]
    end

    subgraph "外部服务"
        APOLLO["Apollo Router / Gateway"]
        SUB["Subgraph Services<br/>开发/测试/生产"]
    end

    UI -->|"REST API 调用"| API
    API -->|"读写数据"| PG
    API -->|"触发 Schema 拉取"| GW
    GW -->|"Introspect Schema"| SUB
    GW -->|"更新路由配置"| APOLLO
    APOLLO -->|"路由请求"| SUB
```

## 2. 技术说明

- 前端：React@18 + TailwindCSS@3 + Vite
- 初始化工具：Vite (React + TypeScript 模板)
- 后端：Express@4 + TypeScript
- 数据库：PostgreSQL（存储子服务注册信息、环境配置、版本历史）
- 进程管理：Concurrently 同时启动前后端开发服务器
- HTTP 客户端：Axios（前端调用后端 API）
- ORM：Prisma（后端与 PostgreSQL 交互）
- 代码高亮：Prism.js（Schema SDL 展示）
- Diff 对比：React-Diff-Viewer（版本对比）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 仪表盘页面，展示环境概览与统计 |
| `/subgraphs` | 子服务列表页面，展示所有子服务 Schema |
| `/environment` | 环境切换页面，开发/测试/生产切换 |
| `/history` | 版本历史页面，查看 Schema 变更记录 |

## 4. API 定义

### 4.1 环境相关

```typescript
// GET /api/environments
interface GetEnvironmentsResponse {
  environments: {
    name: "development" | "testing" | "production";
    label: string;
    active: boolean;
    subgraphCount: number;
    healthyCount: number;
  }[];
}

// POST /api/environments/switch
interface SwitchEnvironmentRequest {
  target: "development" | "testing" | "production";
}

interface SwitchEnvironmentResponse {
  success: boolean;
  environment: string;
  updatedAt: string;
  results: {
    subgraphName: string;
    status: "success" | "failed";
    message?: string;
  }[];
}
```

### 4.2 子服务相关

```typescript
// GET /api/subgraphs?environment={env}
interface GetSubgraphsResponse {
  environment: string;
  subgraphs: {
    id: string;
    name: string;
    version: string;
    url: string;
    status: "healthy" | "warning" | "error" | "unregistered";
    schemaSdl: string;
    typeCount: number;
    fieldCount: number;
    lastUpdatedAt: string;
  }[];
}

// GET /api/subgraphs/:id
interface GetSubgraphDetailResponse {
  id: string;
  name: string;
  version: string;
  url: string;
  status: string;
  schemaSdl: string;
  types: { name: string; kind: string; fieldCount: number }[];
  lastUpdatedAt: string;
}

// POST /api/subgraphs/:id/refresh
interface RefreshSubgraphResponse {
  id: string;
  name: string;
  previousVersion: string;
  currentVersion: string;
  updated: boolean;
}
```

### 4.3 版本历史相关

```typescript
// GET /api/history?subgraphId={id}&limit={n}
interface GetHistoryResponse {
  total: number;
  records: {
    id: string;
    subgraphId: string;
    subgraphName: string;
    version: string;
    previousVersion: string;
    environment: string;
    changeType: "added" | "modified" | "removed";
    summary: string;
    operator: string;
    createdAt: string;
  }[];
}

// GET /api/history/compare?from={versionId}&to={versionId}
interface CompareVersionsResponse {
  from: { version: string; schemaSdl: string };
  to: { version: string; schemaSdl: string };
  diff: string;
}
```

### 4.4 仪表盘相关

```typescript
// GET /api/dashboard
interface GetDashboardResponse {
  currentEnvironment: string;
  totalSubgraphs: number;
  healthySubgraphs: number;
  warningSubgraphs: number;
  errorSubgraphs: number;
  recentChanges: {
    id: string;
    subgraphName: string;
    version: string;
    changeType: string;
    createdAt: string;
  }[];
}
```

## 5. 服务端架构图

```mermaid
graph LR
    subgraph "Express Server"
        CTRL["Controller 层<br/>路由处理 & 参数校验"]
        SVC["Service 层<br/>业务逻辑"]
        REPO["Repository 层<br/>Prisma 数据访问"]
    end

    CTRL --> SVC --> REPO
    REPO -->|"SQL"| PG["PostgreSQL"]
    SVC -->|"HTTP"| SUB["Subgraph Services"]
    SVC -->|"配置写入"| APOLLO["Apollo Router"]
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    Environment ||--o{ SubgraphConfig : contains
    SubgraphConfig ||--o{ SchemaVersion : has
    SchemaVersion ||--o{ ChangeRecord : generates

    Environment {
        string id PK
        string name UK
        string label
        boolean active
        datetime createdAt
        datetime updatedAt
    }

    SubgraphConfig {
        string id PK
        string name UK
        string environmentId FK
        string url
        string status
        string currentVersion
        datetime lastUpdatedAt
        datetime createdAt
    }

    SchemaVersion {
        string id PK
        string subgraphConfigId FK
        string version
        string schemaSdl
        string checksum
        string operator
        datetime createdAt
    }

    ChangeRecord {
        string id PK
        string schemaVersionId FK
        string changeType
        string summary
        string previousVersion
        datetime createdAt
    }
```

### 6.2 数据定义语言

```sql
CREATE TABLE environments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) UNIQUE NOT NULL,
    label VARCHAR(100) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE subgraph_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    environment_id UUID NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
    url VARCHAR(500) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'unregistered',
    current_version VARCHAR(50),
    last_updated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(name, environment_id)
);

CREATE TABLE schema_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subgraph_config_id UUID NOT NULL REFERENCES subgraph_configs(id) ON DELETE CASCADE,
    version VARCHAR(50) NOT NULL,
    schema_sdl TEXT NOT NULL,
    checksum VARCHAR(64) NOT NULL,
    operator VARCHAR(100) NOT NULL DEFAULT 'system',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE change_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    schema_version_id UUID NOT NULL REFERENCES schema_versions(id) ON DELETE CASCADE,
    change_type VARCHAR(20) NOT NULL,
    summary TEXT,
    previous_version VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_subgraph_configs_env ON subgraph_configs(environment_id);
CREATE INDEX idx_schema_versions_subgraph ON schema_versions(subgraph_config_id);
CREATE INDEX idx_schema_versions_created ON schema_versions(created_at DESC);
CREATE INDEX idx_change_records_version ON change_records(schema_version_id);
CREATE INDEX idx_change_records_created ON change_records(created_at DESC);

INSERT INTO environments (name, label, active) VALUES
    ('development', '开发环境', true),
    ('testing', '测试环境', false),
    ('production', '生产环境', false);
```
