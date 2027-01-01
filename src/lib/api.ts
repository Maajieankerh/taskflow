import { supabase } from "@/integrations/supabase/client";
import type { List, ListSummary, Task } from "./types";

/**
 * Data access layer. Every query goes to Supabase PostgreSQL and is filtered by
 * Row Level Security policies on the server. The frontend never supplies user_id:
 * the column defaults to auth.uid() and RLS rejects anything else.
 */

interface ApiError {
  message: string;
  code?: string;
  status?: number;
}

interface Result<T> {
  data: T | null;
  error: ApiError | null;
}

export const NETWORK_MESSAGE =
  "Network error. Please check your internet connection and try again.";
export const SESSION_EXPIRED_MESSAGE = "Your session has expired. Please log in again.";
export const SESSION_FLAG = "taskflow:session-expired";

export function describeError(err: unknown): string {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return "You appear to be offline. Reconnect and try again.";
  }
  const message =
    err instanceof Error
      ? err.message
      : typeof err === "object" && err !== null && "message" in err
        ? String(err.message)
        : "";
  if (err instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(message)) {
    return NETWORK_MESSAGE;
  }
  return message || "Something went wrong. Please try again.";
}

function isSessionError(err: ApiError): boolean {
  return (
    err.status === 401 ||
    err.code === "PGRST301" ||
    /jwt|token.*expired|not authenticated/i.test(err.message)
  );
}

async function unwrap<T>(query: PromiseLike<Result<T>>): Promise<T | null> {
  let res: Result<T>;
  try {
    res = await query;
  } catch (err) {
    throw new Error(describeError(err), { cause: err });
  }
  if (res.error) {
    if (isSessionError(res.error)) {
      // Expired or invalid session: clear it so the route guard sends the user to login.
      sessionStorage.setItem(SESSION_FLAG, "1");
      void supabase.auth.signOut();
      throw new Error(SESSION_EXPIRED_MESSAGE);
    }
    if (res.error.code === "42501") {
      throw new Error("You do not have permission to perform this action.");
    }
    throw new Error(describeError(res.error));
  }
  return res.data;
}

function notFound(): never {
  throw new Error("This item could not be found, or you do not have access to it.");
}

interface RawListRow {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  tasks: { id: string; is_completed: boolean }[];
}

export async function fetchLists(): Promise<ListSummary[]> {
  const rows = await unwrap<RawListRow[]>(
    supabase
      .from("lists")
      .select("id,name,created_at,updated_at,tasks(id,is_completed)")
      .order("updated_at", { ascending: false }),
  );
  return (rows ?? []).map((row) => {
    const total = row.tasks.length;
    const completed = row.tasks.filter((t) => t.is_completed).length;
    return {
      id: row.id,
      name: row.name,
      created_at: row.created_at,
      updated_at: row.updated_at,
      total,
      completed,
      open: total - completed,
    };
  });
}

export async function createList(name: string): Promise<List> {
  const row = await unwrap<List>(
    supabase.from("lists").insert({ name: name.trim() }).select().single(),
  );
  return row ?? notFound();
}

export async function renameList(id: string, name: string): Promise<List> {
  const row = await unwrap<List>(
    supabase.from("lists").update({ name: name.trim() }).eq("id", id).select().maybeSingle(),
  );
  return row ?? notFound();
}

export async function deleteList(id: string): Promise<void> {
  // Tasks are removed by ON DELETE CASCADE. Selecting the deleted row confirms RLS allowed it.
  const row = await unwrap<{ id: string }>(
    supabase.from("lists").delete().eq("id", id).select("id").maybeSingle(),
  );
  if (!row) notFound();
}

export async function fetchList(id: string): Promise<List | null> {
  return unwrap<List>(supabase.from("lists").select().eq("id", id).maybeSingle());
}

export async function fetchTasks(listId: string): Promise<Task[]> {
  const rows = await unwrap<Task[]>(
    supabase
      .from("tasks")
      .select()
      .eq("list_id", listId)
      .order("is_completed", { ascending: true })
      .order("created_at", { ascending: true }),
  );
  return rows ?? [];
}

export async function createTask(listId: string, title: string): Promise<Task> {
  const row = await unwrap<Task>(
    supabase.from("tasks").insert({ list_id: listId, title: title.trim() }).select().single(),
  );
  return row ?? notFound();
}

export async function updateTask(
  id: string,
  patch: Partial<Pick<Task, "title" | "is_completed">>,
): Promise<Task> {
  const next = { ...patch, ...(patch.title !== undefined ? { title: patch.title.trim() } : {}) };
  const row = await unwrap<Task>(
    supabase.from("tasks").update(next).eq("id", id).select().maybeSingle(),
  );
  return row ?? notFound();
}

export async function deleteTask(id: string): Promise<void> {
  const row = await unwrap<{ id: string }>(
    supabase.from("tasks").delete().eq("id", id).select("id").maybeSingle(),
  );
  if (!row) notFound();
}
