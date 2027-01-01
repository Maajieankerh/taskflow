export interface List {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  list_id: string;
  user_id: string;
  title: string;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface ListSummary {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  total: number;
  open: number;
  completed: number;
}
