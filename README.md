# PgOps Agent 🐘

> **AI-powered PostgreSQL infrastructure assistant** — built with LangChain.js, Groq, ChromaDB, and React.

Built for **ByteHubble** — *Reinvent Databases with AI* · Local-first · AWS-ready · Agent-powered.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        User Browser                             │
│                   React Chat UI (Vite 5)                        │
└────────────────────────┬────────────────────────────────────────┘
                         │ HTTP (REST)
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│               Express.js Backend (Node 18+)                     │
│                                                                 │
│  ┌──────────────┐  ┌────────────────┐  ┌─────────────────────┐ │
│  │  POST /chat  │  │  POST /ingest  │  │   GET /health       │ │
│  └──────┬───────┘  └────────┬───────┘  └─────────────────────┘ │
│         │                   │                                   │
│         ▼                   ▼                                   │
│  ┌─────────────────┐  ┌──────────────────────────────────────┐ │
│  │  LangChain      │  │  RAG Pipeline                        │ │
│  │  ReAct Agent    │  │  ingestor → splitter → embeddings    │ │
│  │  (Groq LLM)     │  │  → ChromaDB                         │ │
│  └──────┬──────────┘  └──────────────────────────────────────┘ │
│         │                                                       │
│  ┌──────▼──────────────────────────────────────────────────┐   │
│  │                    6 Agent Tools                        │   │
│  │  📚 knowledge_base  🐘 postgresql_query                 │   │
│  │  📊 prometheus_query  💾 pgbackrest_status              │   │
│  │  🏗️ terraform_state  💻 shell_command                  │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
         │                    │
         ▼                    ▼
┌──────────────┐    ┌───────────────────────────┐
│  ChromaDB    │    │  External Systems          │
│  (Docker)    │    │  PostgreSQL, Prometheus,   │
│  Vectors +   │    │  pgBackRest, Terraform     │
│  Embeddings  │    └───────────────────────────┘
└──────────────┘
```

---

## 📋 Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| Node.js | 18+ | `node --version` |
| Docker & Docker Compose | Latest | For ChromaDB |
| Groq API Key | — | [Get free key](https://console.groq.com) |
| (Optional) PostgreSQL | 14+ | For live SQL queries |
| (Optional) Prometheus | 2.x | For metrics queries |
| (Optional) pgBackRest | 2.x | For backup status |

---

## 🚀 Quick Start

### Step 1 — Clone and configure

```bash
git clone <repo-url>
cd pgops-agent

# Copy and fill environment variables
cp .env.example .env
# Edit .env and add your GROQ_API_KEY
nano .env
```

### Step 2 — Start ChromaDB

```bash
docker-compose up chromadb -d

# Verify it's running
curl http://localhost:8000/api/v1/heartbeat
# Expected: {"nanosecond heartbeat": <timestamp>}
```

### Step 3 — Install and start the backend

```bash
cd backend
npm install
node src/server.js
# Server starts on http://localhost:3001
```

### Step 4 — Ingest sample data

```bash
# Ingest the sample runbook and any data in ./data/
curl -X POST http://localhost:3001/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"dirPath": "./data"}'
```

### Step 5 — Install and start the frontend

```bash
cd ../frontend
npm install
npm run dev
# Open http://localhost:5173
```

---

## 💬 Example Prompts to Try

After starting the application, try these prompts in the chat:

```
"What is the current PostgreSQL backup status?"
"Show me the top 5 slowest queries in the database"
"Is Prometheus scraping all targets successfully?"
"Explain the Terraform infrastructure setup"
"What does the pgBackRest info command show?"
"How do I manually trigger a pgBackRest backup?"
"Show me all tables and their sizes"
"Are there any lock conflicts in the database?"
"What is the database connection utilization?"
"Check disk space on the server"
```

---

## 📥 How to Ingest Your Own Data

The agent's knowledge base grows as you add documents. Supported formats:

| Format | Source Tag | Use case |
|--------|-----------|----------|
| `.tf`, `.tfvars` | `terraform` | Infrastructure configs |
| `.log` | `pgbackrest` | pgBackRest / PostgreSQL logs |
| `.json` | `prometheus` | Exported Prometheus data |
| `.sql` | `postgres_logs` | Query logs |
| `.md` | `runbook` | Runbooks, wikis, docs |
| `.pdf` | `runbook` | PDF documentation |
| `.txt` | `general` | Any text content |

### Via UI
1. Click **Knowledge Base** button in the toolbar
2. Use "Upload File" to upload individual files
3. Or enter a server directory path and click "Ingest"

### Via API
```bash
# Upload a file
curl -X POST http://localhost:3001/api/ingest \
  -F "file=@/path/to/your/runbook.md"

# Ingest a directory
curl -X POST http://localhost:3001/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"dirPath": "/path/to/your/data"}'

# Check collection status
curl http://localhost:3001/api/ingest/status
```

---

## ⚙️ Configuration Reference

All configuration is managed via `.env` (see `.env.example`):

| Variable | Default | Description |
|----------|---------|-------------|
| `GROQ_API_KEY` | — | **Required.** Your Groq API key |
| `GROQ_MODEL` | `llama3-70b-8192` | LLM model name |
| `CHROMA_URL` | `http://localhost:8000` | ChromaDB endpoint |
| `CHROMA_COLLECTION` | `pgops_knowledge` | Vector collection name |
| `PG_CONNECTION_STRING` | — | PostgreSQL connection URL |
| `PROMETHEUS_URL` | `http://localhost:9090` | Prometheus HTTP API |
| `PGBACKREST_STANZA` | `appdb` | pgBackRest stanza name |
| `TERRAFORM_DIR` | `./data/terraform` | Path to Terraform directory |
| `PORT` | `3001` | Backend HTTP port |
| `FRONTEND_URL` | `http://localhost:5173` | Allowed CORS origin |

---

## 🔒 Security Model

The agent operates in **read-only mode** across all tools:

| Tool | Allowed | Blocked |
|------|---------|---------|
| postgresql_query | SELECT, EXPLAIN, SHOW | INSERT, UPDATE, DELETE, DROP, CREATE |
| prometheus_query | GET queries | All write operations |
| pgbackrest_status | info, check, ls | backup, restore, expire |
| terraform_state | show, state list, output | apply, destroy, init |
| shell_command | Diagnostic commands | rm, chmod, sudo, kill, etc. |

---

## 🐳 Docker Deployment (Full Stack)

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop all services
docker-compose down

# Full reset (removes data)
docker-compose down -v
```

---

## ☁️ AWS Deployment Roadmap (Phase 2)

### Architecture
- **Frontend**: Deploy to S3 + CloudFront CDN
- **Backend**: AWS ECS Fargate (containerised Node.js service)
- **ChromaDB**: Replace with Amazon OpenSearch Serverless (vector engine)
- **Secrets**: AWS Secrets Manager for API keys and DB credentials
- **Auth**: Amazon Cognito for user authentication
- **Monitoring**: CloudWatch Logs + Container Insights

### Estimated Cost (production, us-east-1)
| Service | Cost/month |
|---------|-----------|
| ECS Fargate (0.25 vCPU, 0.5GB) | ~$8 |
| OpenSearch Serverless (vector) | ~$50+ |
| CloudFront + S3 | ~$5 |
| Secrets Manager | ~$1 |
| **Total** | **~$65/month** |

---

## 🛠️ Development

```bash
# Backend with auto-reload
cd backend && node --watch src/server.js

# Frontend hot module reload
cd frontend && npm run dev

# Check health
curl http://localhost:3001/api/health | python3 -m json.tool
```

---

## 📁 Project Structure

```
pgops-agent/
├── backend/src/
│   ├── agent/         # LangChain ReAct agent + 6 tools + prompts
│   ├── rag/           # Ingestion, retriever, embeddings, splitter
│   ├── api/           # Express routes + middleware
│   ├── config/        # LLM, ChromaDB, central config
│   └── server.js      # Express entrypoint
├── frontend/src/
│   ├── components/    # ChatWindow, MessageBubble, InputBar, etc.
│   ├── hooks/         # useChat state management
│   ├── services/      # Axios API client
│   └── index.css      # Full dark-theme design system
├── data/
│   ├── runbooks/      # Markdown runbooks → RAG
│   ├── terraform/     # .tf files → RAG
│   ├── logs/          # pgBackRest/PG logs → RAG
│   └── metrics/       # Prometheus exports → RAG
├── docker-compose.yml
└── .env.example
```

---

*Built for ByteHubble — Reinvent Databases with AI* 🐘  
*Stack: Node.js · LangChain.js · Groq · ChromaDB · React · Vite*
