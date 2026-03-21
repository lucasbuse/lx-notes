export interface User {
  id: string;
  email: string;
}

export interface Workspace {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  color: string;
  icon?: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  workspace_id?: string;
  name: string;
  description?: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  workspace_id?: string;
  project_id?: string;
  title: string;
  content?: string;
  tags: string[];
  is_pinned: boolean;
  archived_at?: string;
  created_at: string;
  updated_at: string;
}

export interface CalendarEvent {
  id: string;
  user_id: string;
  workspace_id?: string;
  note_id?: string;
  project_id?: string;
  title: string;
  description?: string;
  start_date: string; // ISO datetime
  end_date?: string; // ISO datetime
  all_day?: boolean;
  reminder?: string;
  recurring_rule?: string;
  created_at: string;
  updated_at: string;
}

export interface Tab {
  id: string;
  label: string;
  icon: string;
  href?: string;
}