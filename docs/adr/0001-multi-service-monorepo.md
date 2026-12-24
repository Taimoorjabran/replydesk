# ADR 0001: One monorepo, one service per job

**Status:** accepted

## Context
ReplyDesk has four distinct workloads: an interactive dashboard, a public API, AI/RAG processing and a background send queue. Each has different scaling and runtime needs.

## Decision
Keep all services in one repository and give each workload its own service:

- **Next.js** for the dashboard: server components, good DX, easy deployment.
- **Node + Express** for the public API: same language as the front end, shared types, huge middleware ecosystem.
- **Python + FastAPI** for AI: the best ecosystem for document parsing, embeddings and evaluation.
- **.NET worker** for the scheduler: strong typing, `BackgroundService` and mature tooling for long-running, reliable jobs.

## Consequences
- One PR can change the schema and every consumer together; CI runs each service's checks.
- More runtimes to install locally, mitigated by Docker Compose.
