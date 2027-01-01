# ReplyDesk

**An AI-powered customer inbox for small businesses.** Add one script tag to a website and customer messages from the chat widget, Telegram and email land in one live inbox. An AI bot trained on the business's own documents answers first and hands over to a human when needed. Owners segment contacts and schedule campaigns.

[![CI](https://github.com/taimoorjabran/replydesk/actions/workflows/ci.yml/badge.svg)](https://github.com/taimoorjabran/replydesk/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

> **Live demo:** [taimoorjabran.github.io/replydesk](https://taimoorjabran.github.io/replydesk/) (landing page and inbox UI with sample data) · **2-minute walkthrough:** _coming soon_

<!-- Replace with a GIF of the inbox + widget once the UI exists -->

## Features

- **Embeddable chat widget** (< 30 KB, no framework) with one-line install
- **Live shared inbox** powered by Supabase Realtime
- **AI support bot** with retrieval-augmented generation (RAG): upload PDFs or URLs, get answers with cited sources, automatic hand-off to a human
- **Multi-tenant workspaces** isolated with Postgres row-level security
- **Public REST API** with API keys, rate limiting and Swagger docs
- **Campaigns**: rule-based contact segments and scheduled email sends with delivery stats
- **i18n with right-to-left support** (English, Arabic, Hebrew) and WCAG-minded accessibility

## Architecture

```mermaid
flowchart LR
  W[Chat widget<br/>TypeScript] -->|REST| API
  WEB[Dashboard<br/>Next.js + React] -->|Auth, Realtime| SB[(Supabase<br/>Postgres + pgvector)]
  WEB -->|REST| API
  API[Public API<br/>Node + Express] --> SB
  API -->|answer| AI[AI service<br/>Python + FastAPI]
  AI --> SB
  AI --> LLM[Claude / OpenAI]
  SCH[Campaign scheduler<br/>.NET worker] --> SB
  SCH --> MAIL[Resend email]
```

| Folder | Stack | Responsibility |
|---|---|---|
| [`apps/web`](apps/web) | Next.js, React, TypeScript, Tailwind | Dashboard: inbox, contacts, segments, campaigns, analytics |
| [`services/api`](services/api) | Node.js, Express, TypeScript | Public REST API, API keys, webhooks, widget endpoints |
| [`services/ai`](services/ai) | Python, FastAPI | Document ingestion, embeddings, RAG answers, per-workspace quotas |
| [`services/scheduler`](services/scheduler) | .NET, C# | Campaign scheduling, send queue, retries, delivery stats |
| [`widget`](widget) | TypeScript, esbuild | Embeddable chat bubble |
| [`supabase`](supabase) | PostgreSQL | Schema, row-level security policies, seed data |

Design decisions are recorded in [`docs/adr`](docs/adr).

## Getting started

Prerequisites: Node 20+, .NET 10 SDK, Python 3.9+, [Supabase CLI](https://supabase.com/docs/guides/cli), Docker.

```bash
cp .env.example .env          # fill in keys
supabase start                # local Postgres, Auth, Realtime
supabase db reset             # apply migrations + seed
npm ci                        # install exactly what package-lock.json pins
npm run dev:web               # http://localhost:3000
npm run dev:api               # http://localhost:4000  (Swagger at /docs)
```

> Use `npm ci`, not `npm install`, for a fresh setup. npm 11 has a bug where `npm install` rewrites the lockfile and drops the native CSS binaries Tailwind needs (`lightningcss-*`), so the dashboard fails with `Cannot find module '../lightningcss.<platform>.node'`. npm 12+ handles this correctly. If you hit it, run `npm ci` to restore a clean install.

AI service and scheduler:

```bash
cd services/ai && python3 -m venv .venv && . .venv/bin/activate && pip install -e ".[dev]" && uvicorn app.main:app --reload
cd services/scheduler && dotnet run --project src
```

Or run all backend services in containers: `docker compose up --build`.

## Testing

```bash
npm test                                  # API (Vitest + Supertest)
cd services/ai && pytest                  # AI service
cd services/scheduler && dotnet test      # scheduler
```

## Roadmap

- [x] Monorepo scaffold, schema with RLS, CI
- [ ] Auth + workspaces + contacts
- [ ] Widget → live inbox
- [ ] Knowledge base upload + RAG bot with citations + human hand-off
- [ ] Public API with API keys + outgoing webhooks
- [ ] Segments + scheduled email campaigns + delivery stats
- [ ] Analytics dashboard, RTL polish, Playwright e2e, deployment, demo video

## Author

Built by **Taimoor Jabran**, full-stack engineer (React, Next.js, Node.js, .NET, Python, AI).

[Portfolio](https://portfolio-d1ry.onrender.com/) · [LinkedIn](https://linkedin.com/in/taimoorjabran) · [GitHub](https://github.com/taimoorjabran)

Open to full-time roles and freelance projects. Want a chat widget and AI support bot like this on your own site? Get in touch through the portfolio.

## License

[MIT](LICENSE)
