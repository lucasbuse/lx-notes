-- ============================================
-- LX NOTES - MIGRAÇÃO COMPLETA DO SCHEMA
-- ============================================
-- Execute este arquivo completo no Supabase SQL Editor
-- Este arquivo combina 001_initial_schema.sql e 002_expanded_schema.sql
-- Data: 2025-03-20
-- ============================================

-- 1. Extensões
create extension if not exists "uuid-ossp";

-- ============================================
-- 2. WORKSPACES
-- ============================================
create table if not exists workspaces (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  name text not null,
  description text,
  color text default '#3b82f6',
  icon text,
  is_default boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists workspaces_user_id_idx on workspaces(user_id);
create index if not exists workspaces_is_default_idx on workspaces(is_default);

-- ============================================
-- 3. PROJECTS
-- ============================================
create table if not exists projects (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  workspace_id uuid references workspaces(id) on delete set null,
  name text not null,
  description text,
  color text default '#3b82f6',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists projects_user_id_idx on projects(user_id);
create index if not exists projects_workspace_id_idx on projects(workspace_id);

-- ============================================
-- 4. NOTES
-- ============================================
create table if not exists notes (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  workspace_id uuid references workspaces(id) on delete set null,
  project_id uuid references projects(id) on delete set null,
  title text not null,
  content text,
  tags text[] default '{}',
  is_pinned boolean default false,
  archived_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists notes_user_id_idx on notes(user_id);
create index if not exists notes_workspace_id_idx on notes(workspace_id);
create index if not exists notes_project_id_idx on notes(project_id);
create index if not exists notes_updated_at_idx on notes(updated_at desc);
create index if not exists notes_is_pinned_idx on notes(is_pinned);

-- ============================================
-- 5. CALENDAR EVENTS
-- ============================================
create table if not exists calendar_events (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  workspace_id uuid references workspaces(id) on delete set null,
  note_id uuid references notes(id) on delete cascade,
  project_id uuid references projects(id) on delete cascade,
  title text not null,
  description text,
  start_date timestamptz not null,
  end_date timestamptz,
  all_day boolean default false,
  reminder timestamptz,
  recurring_rule text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists calendar_events_user_id_idx on calendar_events(user_id);
create index if not exists calendar_events_workspace_id_idx on calendar_events(workspace_id);
create index if not exists calendar_events_start_date_idx on calendar_events(start_date);
create index if not exists calendar_events_note_id_idx on calendar_events(note_id);
create index if not exists calendar_events_project_id_idx on calendar_events(project_id);

-- ============================================
-- 6. MINDMAPS
-- ============================================
create table if not exists mindmaps (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  workspace_id uuid references workspaces(id) on delete set null,
  title text not null,
  description text,
  layout text default 'free',
  data jsonb default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists mindmaps_user_id_idx on mindmaps(user_id);
create index if not exists mindmaps_workspace_id_idx on mindmaps(workspace_id);

-- ============================================
-- 7. WORKFLOWS
-- ============================================
create table if not exists workflows (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  workspace_id uuid references workspaces(id) on delete set null,
  title text not null,
  description text,
  icon text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists workflow_steps (
  id uuid default uuid_generate_v4() primary key,
  workflow_id uuid references workflows(id) on delete cascade,
  title text not null,
  description text,
  order_index integer not null,
  checklist jsonb default '[]',
  status text default 'pending',
  due_date timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Tabela para rastrear execuções de workflows (histórico)
create table if not exists workflow_runs (
  id uuid default uuid_generate_v4() primary key,
  workflow_id uuid references workflows(id) on delete cascade,
  user_id uuid references auth.users not null,
  started_at timestamptz default now(),
  completed_at timestamptz,
  status text default 'in_progress' -- in_progress, completed, abandoned
);

-- Índices
create index if not exists workflows_user_id_idx on workflows(user_id);
create index if not exists workflows_workspace_id_idx on workflows(workspace_id);
create index if not exists workflow_steps_workflow_id_idx on workflow_steps(workflow_id);
create index if not exists workflow_runs_workflow_id_idx on workflow_runs(workflow_id);
create index if not exists workflow_runs_user_id_idx on workflow_runs(user_id);

-- ============================================
-- 8. TIME ENTRIES
-- ============================================
create table if not exists time_entries (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  note_id uuid references notes(id) on delete cascade,
  calendar_event_id uuid references calendar_events(id) on delete cascade,
  workflow_step_id uuid references workflow_steps(id) on delete cascade,
  description text,
  start_time timestamptz not null,
  end_time timestamptz,
  duration interval generated always as (end_time - start_time) stored,
  tags text[] default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists time_entries_user_id_idx on time_entries(user_id);
create index if not exists time_entries_note_id_idx on time_entries(note_id);
create index if not exists time_entries_calendar_event_id_idx on time_entries(calendar_event_id);
create index if not exists time_entries_workflow_step_id_idx on time_entries(workflow_step_id);
create index if not exists time_entries_start_time_idx on time_entries(start_time);

-- ============================================
-- 9. ACTIVITY LOGS
-- ============================================
create table if not exists activity_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

create index if not exists activity_logs_user_id_idx on activity_logs(user_id);
create index if not exists activity_logs_created_at_idx on activity_logs(created_at desc);
create index if not exists activity_logs_entity_idx on activity_logs(entity_type, entity_id);

-- ============================================
-- 10. ROW LEVEL SECURITY (RLS)
-- ============================================
alter table workspaces enable row level security;
alter table projects enable row level security;
alter table notes enable row level security;
alter table calendar_events enable row level security;
alter table mindmaps enable row level security;
alter table workflows enable row level security;
alter table workflow_steps enable row level security;
alter table workflow_runs enable row level security;
alter table time_entries enable row level security;
alter table activity_logs enable row level security;

-- Policies
create policy "Users can manage own workspaces" on workspaces
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage own projects" on projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage own notes" on notes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage own calendar events" on calendar_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage own mindmaps" on mindmaps
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage own workflows" on workflows
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage own workflow steps" on workflow_steps
  for all using (auth.uid() = (select user_id from workflows where id = workflow_id));

create policy "Users can manage own workflow runs" on workflow_runs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage own time entries" on time_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage own activity logs" on activity_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================
-- 11. TRIGGERS
-- ============================================
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Triggers para updated_at
create trigger set_updated_at_workspaces
  before update on workspaces
  for each row execute procedure update_updated_at();

create trigger set_updated_at_projects
  before update on projects
  for each row execute procedure update_updated_at();

create trigger set_updated_at_notes
  before update on notes
  for each row execute procedure update_updated_at();

create trigger set_updated_at_calendar_events
  before update on calendar_events
  for each row execute procedure update_updated_at();

create trigger set_updated_at_mindmaps
  before update on mindmaps
  for each row execute procedure update_updated_at();

create trigger set_updated_at_workflows
  before update on workflows
  for each row execute procedure update_updated_at();

create trigger set_updated_at_workflow_steps
  before update on workflow_steps
  for each row execute procedure update_updated_at();

create trigger set_updated_at_workflow_runs
  before update on workflow_runs
  for each row execute procedure update_updated_at();

-- Trigger: criar workspace padrão no signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.workspaces (user_id, name, is_default)
  values (new.id, 'Workspace Pessoal', true);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================
-- 12. HABILITAR EXTENSÕES ADICIONAIS
-- ============================================
-- Para o JSONB eFull-Text Search (se necessário no futuro)
create extension if not exists "pg_trgm";

-- ============================================
-- FIM DA MIGRAÇÃO
-- ============================================
-- Todas as tabelas criadas e configuradas com:
-- - Row Level Security (RLS)
-- - Policies por usuário
-- - Triggers de updated_at
-- - Trigger automático de workspace padrão
--
-- Verifique se todas as tabelas foram criadas executando:
--   SELECT table_name FROM information_schema.tables
--   WHERE table_schema = 'public' ORDER BY table_name;
-- ============================================
