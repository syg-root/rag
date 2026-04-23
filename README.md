

---

## 🔎 系统架构与核心流程

### 系统架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                         RAGFlow 系统架构                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────┐      ┌──────────────┐      ┌──────────────┐  │
│  │   Web 前端    │ ──── │  Flask API   │ ──── │   LLM 服务    │  │
│  │  (React+Vite)│      │   (Python)   │      │  (OpenAI等)   │  │
│  └──────────────┘      └──────────────┘      └──────────────┘  │
│         │                    │                     │            │
│         ▼                    ▼                     ▼            │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                      数据存储层                               ││
│  │  ┌────────┐  ┌───────────┐  ┌────────┐  ┌────────────┐     ││
│  │  │ MySQL  │  │ES/Infinity│  │ Redis  │  │   MinIO    │     ││
│  │  │(元数据) │  │(全文+向量) │  │(缓存)  │  │  (文件存储) │     ││
│  │  └────────┘  └───────────┘  └────────┘  └────────────┘     ││
│  └─────────────────────────────────────────────────────────────┘│
│                              │                                  │
│                              ▼                                  │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                    DeepDoc 文档解析                          ││
│  │  PDF解析 │ OCR识别 │ 布局分析 │ 表格识别 │ 多模态处理         ││
│  └─────────────────────────────────────────────────────────────┘│
│                              │                                  │
│                              ▼                                  │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                    Agent 工作流引擎                          ││
│  │  对话引擎 │ 知识库管理 │ MCP集成 │ 代码执行(Sandbox)           ││
│  └─────────��───────────────────────────────────────────────────┘│
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### 核心流程

#### 1. 文档处理流程 (Ingestion Pipeline)

```
用户上传文档 → 文件存储(MinIO) → 文件解析器(deepdoc/)
     │
     ▼
┌──────────────────┐     ┌──────────────────┐
│  DeepDoc/MinerU  │────▶│  布局分析与OCR   │
│     Docling      │     │    (vision/)     │
└──────────────────┘     └────────┬─────────┘
                                 │
                                 ▼
                      ┌──────────────────┐
                      │    文本分块       │
                      │   (Chunking)     │
                      └────────┬─────────┘
                               │
                               ▼
                      ┌──────────────────┐
                      │    向量化嵌入    │
                      │   (Embedding)   │
                      └────────┬─────────┘
                               │
                               ▼
                      ┌──────────────────┐
                      │   索引存储       │
                      │ (ES/Infinity)   │
                      └──────────────────┘
```

#### 2. 问答流程 (RAG Query Flow)

```
用户问题 → 问题向量化(Embedding) → 相似度检索(ES/Infinity)
                                        │
                                        ▼
                              ┌──────────────────┐
                              │  重排序(Rerank)  │
                              └────────┬─────────┘
                                        │
                                        ▼
                              ┌──────────────────┐
                              │  LLM 生成答案    │
                              │  (Grounded Ans.) │
                              └──────────────────┘
```

#### 3. Agent 工作流流程

```
用户请求 → Agent编排器(Canvas) → 组件执行
                                 │
              ┌──────────────────┼──────────────────┐
              ▼                  ▼                  ▼
         ┌───────┐         ┌───────┐         ┌───────┐
         │ LLM   │         │检索组件│         │工具组件│
         │组件    │         │        │         │        │
         └───┬───┘         └───┬───┘         └───┬───┘
             │                 │                 │
             └─────────────────┼─────────────────┘
                               │
                               ▼
                      ┌──────────────────┐
                      │   记忆管理       │
                      │   (Memory)       │
                      └──────────────────┘
```

### 目录结构说明

| 目录/文件 | 功能说明 |
|-----------|----------|
| **`/api/`** | Flask API 后端 |
| `api/ragflow_server.py` | Flask应用入口,初始化数据库、插件、API路由 |
| `api/apps/kb_app.py` | 知识库管理API |
| `api/apps/dialog_app.py` | 对话/聊天API |
| `api/apps/document_app.py` | 文档处理API |
| `api/apps/canvas_app.py` | Agent工作流画布API |
| `api/apps/chunk_app.py` | 分块管理API |
| `api/apps/llm_app.py` | LLM模型配置API |
| `api/apps/file_app.py` | 文件上传/下载API |
| `api/apps/connector_app.py` | 数据源连接器API |
| `api/apps/mcp_server_app.py` | MCP服务器管理API |
| `api/db/db_models.py` | SQLAlchemy数据库模型 |
| `api/db/services/` | 业务逻辑服务层 |
| **`/rag/`** | RAG核心引擎 |
| `rag/llm/` | LLM接口抽象层(Chat/Embedding/Rerank) |
| `rag/flow/` | RAG处理流程(Chunk/Retrieval) |
| `rag/graphrag/` | 知识图谱RAG |
| `rag/nlp/` | NLP工具集 |
| `rag/prompts/` | 提示词模板 |
| `rag/advanced_rag/` | 高级RAG策略 |
| `rag/svr/` | 向量检索服务客户端 |
| **`/agent/`** | Agent系统 |
| `agent/canvas.py` | Agent工作流编排器 |
| `agent/component/` | Agent组件(LLM/检索/分类等) |
| `agent/templates/` | 预置Agent模板 |
| `agent/tools/` | Agent工具集 |
| `agent/sandbox/` | 代码执行沙箱 |
| `agent/plugin/` | 插件系统 |
| **`/deepdoc/`** | 文档解析引擎 |
| `deepdoc/parser/` | 文档解析器(PDF/Word/Excel/PPT) |
| `deepdoc/vision/` | 视觉处理(OCR/布局分析) |
| **`/web/`** | React前端(Vite) |
| `web/src/pages/` | 页面组件 |
| `web/src/components/` | 通用组件 |
| `web/src/services/` | API调用服务 |
| `web/src/hooks/` | React Hooks |
| `web/src/stores/` | Zustand状态管理 |
| **`/docker/`** | Docker配置 |
| `docker/docker-compose.yml` | 主服务编排(CPU/GPU) |
| `docker/docker-compose-base.yml` | 基础服务编排 |
| `docker/.env` | 环境变量配置 |
| `docker/entrypoint.sh` | 容器启动脚本 |
| **`/sdk/`** | SDK开发包 |
| `sdk/python/` | Python SDK |

### Docker启动命令

#### 快速启动 (使用预编译镜像)

```bash
# 克隆代码
git clone https://github.com/syg-root/rag.git
cd ragflow/docker


docker compose -f docker-compose.yml --profile gpu up -d

# 查看日志
docker logs -f docker-ragflow-cpu-1

# 停止服务
docker compose -f docker-compose.yml down
```

#### 启动基础服务 (开发模式)

```bash
cd ragflow/docker

# 启动 MySQL + Redis + MinIO + Elasticsearch
docker compose -f docker-compose-base.yml up -d

# 可选: 启动其他服务
docker compose -f docker-compose-base.yml --profile elasticsearch up -d   # ES (默认)
docker compose -f docker-compose-base.yml --profile infinity up -d       # Infinity向量库
docker compose -f docker-compose-base.yml --profile opensearch up -d     # OpenSearch
docker compose -f docker-compose-base.yml --profile sandbox up -d       # 代码沙箱
docker compose -f docker-compose-base.yml --profile kibana up -d        # Kibana监控
```

#### 自定义配置

```bash
# 修改 .env 配置端口
SVR_HTTP_PORT=9380        # API服务端口
SVR_WEB_HTTP_PORT=80      # Web服务端口
MINIO_PORT=9000           # 对象存储端口
ES_PORT=9200              # Elasticsearch端口

# 使用自定义镜像
export RAGFLOW_IMAGE=syg110/ragflow:latest
docker compose -f docker-compose.yml --profile cpu up -d
```


### 环境要求

- CPU >= 4核
- RAM >= 16GB
- 磁盘 >= 50GB
- Docker >= 24.0.0
- Python 3.12+
- Node.js >= 18.20.4

### 本地开发

```bash
# 1. 安装依赖
pipx install uv pre-commit
uv sync --python 3.12 --all-extras
uv run python download_deps.py

# 2. 启动基础服务
docker compose -f docker/docker-compose-base.yml up -d

# 3. 添加 hosts 解析
echo "127.0.0.1 es01 infinity mysql minio redis sandbox-executor-manager" >> /etc/hosts

# 4. 启动后端
source .venv/bin/activate
export PYTHONPATH=$(pwd)
bash docker/launch_backend_service.sh

# 5. 启动前端
cd web && npm install && npm run dev
```

