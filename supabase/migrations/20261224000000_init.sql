-- ReplyDesk initial schema: multi-tenant workspaces, contacts, conversations,
-- knowledge base (pgvector), campaigns. Every tenant table is protected by RLS.

create extension if not exists vector;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- workspaces
create table public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  locale      text not null default 'en',
  created_at  timestamptz not null default now()
);

create type public.member_role as enum ('owner', 'admin', 'agent');

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         public.member_role not null default 'agent',
  created_at   timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

-- Is the signed-in user a member of this workspace?
create or replace function public.is_member(ws uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = ws and user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------- contacts
create table public.contacts (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  name          text,
  email         text,
  phone         text,
  tags          text[] not null default '{}',
  attributes    jsonb not null default '{}',
  created_at    timestamptz not null default now(),
  unique (workspace_id, email)
);
create index contacts_workspace_idx on public.contacts (workspace_id, created_at desc);
create index contacts_tags_idx on public.contacts using gin (tags);

-- ---------------------------------------------------------------- conversations
create type public.channel as enum ('widget', 'telegram', 'email', 'whatsapp');
create type public.conversation_status as enum ('bot', 'open', 'snoozed', 'closed');

create table public.conversations (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references public.workspaces(id) on delete cascade,
  contact_id       uuid not null references public.contacts(id) on delete cascade,
  channel          public.channel not null,
  status           public.conversation_status not null default 'bot',
  assignee_id      uuid references auth.users(id) on delete set null,
  last_message_at  timestamptz not null default now(),
  created_at       timestamptz not null default now()
);
create index conversations_inbox_idx
  on public.conversations (workspace_id, status, last_message_at desc);

create type public.sender_type as enum ('contact', 'agent', 'bot', 'system');

create table public.messages (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references public.workspaces(id) on delete cascade,
  conversation_id  uuid not null references public.conversations(id) on delete cascade,
  sender_type      public.sender_type not null,
  sender_id        uuid,
  body             text not null,
  citations        jsonb,          -- knowledge-base chunks the bot used
  created_at       timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);

-- ---------------------------------------------------------------- knowledge base
create table public.kb_documents (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  title         text not null,
  source_url    text,
  status        text not null default 'pending' check (status in ('pending', 'ready', 'failed')),
  created_at    timestamptz not null default now()
);

create table public.kb_chunks (
  id            bigint generated always as identity primary key,
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  document_id   uuid not null references public.kb_documents(id) on delete cascade,
  content       text not null,
  embedding     vector(1536) not null
);
create index kb_chunks_embedding_idx on public.kb_chunks using hnsw (embedding vector_cosine_ops);

-- Nearest chunks for one workspace (called by the AI service).
create or replace function public.match_kb_chunks(
  ws uuid, query_embedding vector(1536), match_count int default 5
)
returns table (id bigint, document_id uuid, content text, similarity float)
language sql stable
as $$
  select c.id, c.document_id, c.content, 1 - (c.embedding <=> query_embedding) as similarity
  from public.kb_chunks c
  where c.workspace_id = ws
  order by c.embedding <=> query_embedding
  limit match_count;
$$;

-- ---------------------------------------------------------------- API keys
create table public.api_keys (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  name          text not null,
  prefix        text not null,          -- first chars, shown in the UI
  key_hash      text not null unique,   -- sha256 of the full key; the key itself is never stored
  last_used_at  timestamptz,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------- campaigns
create table public.segments (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  name          text not null,
  rules         jsonb not null default '{"all": []}',
  created_at    timestamptz not null default now()
);

create type public.campaign_status as enum ('draft', 'scheduled', 'sending', 'sent', 'failed');

create table public.campaigns (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references public.workspaces(id) on delete cascade,
  segment_id     uuid references public.segments(id) on delete set null,
  name           text not null,
  subject        text not null,
  body_html      text not null,
  status         public.campaign_status not null default 'draft',
  scheduled_at   timestamptz,
  sent_at        timestamptz,
  created_at     timestamptz not null default now()
);
create index campaigns_due_idx on public.campaigns (status, scheduled_at);

create table public.campaign_deliveries (
  id            bigint generated always as identity primary key,
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  campaign_id   uuid not null references public.campaigns(id) on delete cascade,
  contact_id    uuid not null references public.contacts(id) on delete cascade,
  status        text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'bounced')),
  attempts      int not null default 0,
  error         text,
  updated_at    timestamptz not null default now(),
  unique (campaign_id, contact_id)
);

-- ---------------------------------------------------------------- row-level security
alter table public.workspaces          enable row level security;
alter table public.workspace_members   enable row level security;
alter table public.contacts            enable row level security;
alter table public.conversations       enable row level security;
alter table public.messages            enable row level security;
alter table public.kb_documents        enable row level security;
alter table public.kb_chunks           enable row level security;
alter table public.api_keys            enable row level security;
alter table public.segments            enable row level security;
alter table public.campaigns           enable row level security;
alter table public.campaign_deliveries enable row level security;

create policy "members read their workspaces" on public.workspaces
  for select using (public.is_member(id));

create policy "members read memberships" on public.workspace_members
  for select using (public.is_member(workspace_id));

-- Same policy for every table that carries workspace_id.
do $$
declare t text;
begin
  foreach t in array array[
    'contacts', 'conversations', 'messages', 'kb_documents', 'kb_chunks',
    'api_keys', 'segments', 'campaigns', 'campaign_deliveries'
  ] loop
    execute format(
      'create policy "workspace members only" on public.%I for all
         using (public.is_member(workspace_id))
         with check (public.is_member(workspace_id))', t);
  end loop;
end $$;

-- Live inbox updates
alter publication supabase_realtime add table public.conversations, public.messages;
