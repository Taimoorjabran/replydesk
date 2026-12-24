# ADR 0002: Tenant isolation with Postgres row-level security

**Status:** accepted

## Context
Every business (workspace) must only ever see its own contacts, conversations and documents. Filtering by `workspace_id` in application code is easy to forget in one query.

## Decision
Every tenant table carries `workspace_id` and has row-level security policies that allow access only to members of that workspace (`public.is_member(workspace_id)`). The dashboard talks to Supabase with the user's JWT, so the database enforces isolation. Backend services that must act across tenants use the service-role key and always scope queries explicitly.

## Consequences
- A missing `WHERE` clause in the dashboard cannot leak data.
- Policies must be tested; see `supabase/tests` (planned).
