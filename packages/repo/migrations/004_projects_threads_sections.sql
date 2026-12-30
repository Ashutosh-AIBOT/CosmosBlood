-- V004_projects_threads_sections.sql
-- Normalized single source of truth for projects, threads, sections, pins, and sidebar order.
-- Compatible with bsqlite SQL subset (no WITH RECURSIVE, no EXPLAIN, no correlated subqueries).

CREATE TABLE IF NOT EXISTS projects_v2 (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  owner_user_id TEXT NOT NULL,
  scope_level TEXT NOT NULL,
  scope_id TEXT NOT NULL,
  title TEXT NOT NULL,
  card_type TEXT NOT NULL,
  workspace_dir TEXT,
  powers_json TEXT NOT NULL,
  welcome_md_path TEXT,
  revision BIGINT NOT NULL,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS threads_v2 (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  owner_user_id TEXT NOT NULL,
  parent_thread_id TEXT,
  forked_from_id TEXT,
  title TEXT NOT NULL,
  status TEXT NOT NULL,
  pinned INTEGER NOT NULL,
  archived INTEGER NOT NULL,
  is_default INTEGER NOT NULL,
  provider TEXT,
  model_id TEXT,
  connection_id TEXT,
  position BIGINT NOT NULL,
  work_context TEXT,
  revision BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS sidebar_sections_v2 (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  owner_user_id TEXT NOT NULL,
  scope_key TEXT NOT NULL,
  name TEXT NOT NULL,
  collapsed INTEGER NOT NULL,
  position BIGINT NOT NULL,
  revision BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS sidebar_section_items (
  section_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  position BIGINT NOT NULL,
  PRIMARY KEY (section_id, project_id)
);

CREATE TABLE IF NOT EXISTS sidebar_user_prefs (
  user_id TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  scope_key TEXT NOT NULL,
  view_mode TEXT NOT NULL,
  pinned_project_ids_json TEXT NOT NULL,
  recent_project_ids_json TEXT NOT NULL,
  agent_order_json TEXT NOT NULL,
  revision BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  PRIMARY KEY (user_id, tenant_id, scope_key)
);

CREATE INDEX IF NOT EXISTS idx_projects_v2_scope ON projects_v2 (tenant_id, scope_id);
CREATE INDEX IF NOT EXISTS idx_threads_v2_project ON threads_v2 (tenant_id, project_id);
CREATE INDEX IF NOT EXISTS idx_sidebar_sections_scope ON sidebar_sections_v2 (tenant_id, scope_key);
