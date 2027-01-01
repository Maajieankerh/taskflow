import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  ClipboardList,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import AppHeader from "@/components/AppHeader";
import ConfirmDialog from "@/components/ConfirmDialog";
import ListFormModal from "@/components/ListFormModal";
import Spinner from "@/components/Spinner";
import TaskItem from "@/components/TaskItem";
import { useToast } from "@/context/ToastContext";
import {
  createTask,
  deleteList,
  deleteTask,
  describeError,
  fetchList,
  fetchTasks,
  renameList,
  updateTask,
} from "@/lib/api";
import { formatDateTime, pluralize } from "@/lib/format";
import type { List, Task } from "@/lib/types";
import { validateTaskTitle } from "@/lib/validation";

export const Route = createFileRoute("/_authenticated/lists/$listId")({
  head: () => ({
    meta: [
      { title: "List | TaskFlow" },
      { name: "description", content: "View and manage the tasks in your list." },
      { property: "og:title", content: "List | TaskFlow" },
      { property: "og:description", content: "View and manage the tasks in your list." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ListPage,
});

type Filter = "all" | "open" | "completed";

function ListPage() {
  const { listId } = Route.useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [list, setList] = useState<List | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newTitleError, setNewTitleError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  const [busyTaskIds, setBusyTaskIds] = useState<Set<string>>(new Set());
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState(false);

  const [renameOpen, setRenameOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [deleteListOpen, setDeleteListOpen] = useState(false);
  const [deletingList, setDeletingList] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const found = await fetchList(listId);
      if (!found) {
        setNotFound(true);
        setList(null);
        setTasks([]);
        return;
      }
      setNotFound(false);
      setList(found);
      setTasks(await fetchTasks(listId));
    } catch (err) {
      setLoadError(describeError(err));
    } finally {
      setLoading(false);
    }
  }, [listId]);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const completed = tasks.filter((t) => t.is_completed).length;
    return { total: tasks.length, completed, open: tasks.length - completed };
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    if (filter === "open") return tasks.filter((t) => !t.is_completed);
    if (filter === "completed") return tasks.filter((t) => t.is_completed);
    return tasks;
  }, [tasks, filter]);

  const setBusy = (id: string, on: boolean) =>
    setBusyTaskIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const handleAdd = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const problem = validateTaskTitle(newTitle);
    setNewTitleError(problem);
    if (problem || adding) return;
    setAdding(true);
    try {
      await createTask(listId, newTitle);
      setNewTitle("");
      toast.success("Task added.");
      await load();
    } catch (err) {
      toast.error(describeError(err));
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (task: Task) => {
    setBusy(task.id, true);
    try {
      const updated = await updateTask(task.id, { is_completed: !task.is_completed });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success(updated.is_completed ? "Task completed. Nice work!" : "Task reopened.");
      void refreshListMeta();
    } catch (err) {
      toast.error(describeError(err));
    } finally {
      setBusy(task.id, false);
    }
  };

  const handleSaveTitle = async (task: Task, title: string): Promise<boolean> => {
    setBusy(task.id, true);
    try {
      const updated = await updateTask(task.id, { title });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success("Task updated.");
      return true;
    } catch (err) {
      toast.error(describeError(err));
      return false;
    } finally {
      setBusy(task.id, false);
    }
  };

  const handleDeleteTask = async () => {
    if (!taskToDelete) return;
    setDeletingTask(true);
    try {
      await deleteTask(taskToDelete.id);
      setTasks((prev) => prev.filter((t) => t.id !== taskToDelete.id));
      toast.success("Task deleted.");
      setTaskToDelete(null);
      void refreshListMeta();
    } catch (err) {
      toast.error(describeError(err));
    } finally {
      setDeletingTask(false);
    }
  };

  // Re-reads only the list row so the "last updated" timestamp stays accurate.
  const refreshListMeta = async () => {
    try {
      const fresh = await fetchList(listId);
      if (fresh) setList(fresh);
    } catch {
      /* non-critical: the main data is already up to date */
    }
  };

  const handleRename = async (name: string) => {
    setRenaming(true);
    try {
      const updated = await renameList(listId, name);
      setList(updated);
      setRenameOpen(false);
      toast.success("List renamed.");
    } catch (err) {
      toast.error(describeError(err));
    } finally {
      setRenaming(false);
    }
  };

  const handleDeleteList = async () => {
    setDeletingList(true);
    try {
      await deleteList(listId);
      toast.success("List and its tasks were deleted.");
      await navigate({ to: "/dashboard", replace: true });
    } catch (err) {
      toast.error(describeError(err));
      setDeletingList(false);
    }
  };

  const percent = counts.total === 0 ? 0 : Math.round((counts.completed / counts.total) * 100);

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <Link
          to="/dashboard"
          className="mb-6 inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-slate-500 transition hover:text-indigo-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to dashboard
        </Link>

        {loading ? (
          <div
            className="flex items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-16 text-sm text-slate-500"
            role="status"
          >
            <Spinner className="h-5 w-5 text-indigo-600" /> Loading list…
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-4 rounded-2xl border border-red-200 bg-red-50 p-8 text-center"
          >
            <AlertCircle className="h-10 w-10 text-red-500" aria-hidden="true" />
            <div>
              <p className="font-semibold text-red-800">We couldn’t load this list</p>
              <p className="mt-1 text-sm text-red-700">{loadError}</p>
            </div>
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-red-700 shadow-sm ring-1 ring-red-200 hover:bg-red-100"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
            </button>
          </div>
        ) : notFound || !list ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <h1 className="text-lg font-semibold text-slate-900">List not found</h1>
            <p className="mt-1 text-sm text-slate-500">
              This list may have been deleted, or you do not have access to it.
            </p>
            <Link
              to="/dashboard"
              className="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Go to dashboard
            </Link>
          </div>
        ) : (
          <div className="animate-fade-in">
            <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h1 className="break-words text-2xl font-semibold tracking-tight text-slate-900">
                    {list.name}
                  </h1>
                  <p className="mt-1 text-xs text-slate-500">
                    Last updated {formatDateTime(list.updated_at)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRenameOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" /> Rename
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteListOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <Stat label="Total" value={counts.total} />
                <Stat label="Open" value={counts.open} className="text-amber-600" />
                <Stat label="Completed" value={counts.completed} className="text-emerald-600" />
              </div>
              <div className="mt-4">
                <div className="mb-1.5 flex justify-between text-xs text-slate-500">
                  <span>{pluralize(counts.open, "task")} left to do</span>
                  <span className="tabular-nums">{percent}% complete</span>
                </div>
                <div
                  className="h-2 overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Completion progress"
                >
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            </section>

            <form onSubmit={handleAdd} noValidate className="mb-6">
              <label htmlFor="new-task" className="mb-1.5 block text-sm font-medium text-slate-700">
                Add a task
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="new-task"
                  value={newTitle}
                  maxLength={320}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    if (newTitleError) setNewTitleError(null);
                  }}
                  placeholder="What needs to be done?"
                  aria-invalid={Boolean(newTitleError)}
                  aria-describedby={newTitleError ? "new-task-error" : undefined}
                  className={`min-w-0 flex-1 rounded-xl border bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 shadow-sm focus:outline-none focus:ring-2 ${
                    newTitleError
                      ? "border-red-400 focus:ring-red-200"
                      : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-200"
                  }`}
                />
                <button
                  type="submit"
                  disabled={adding}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-60"
                >
                  {adding ? <Spinner /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                  {adding ? "Adding…" : "Add task"}
                </button>
              </div>
              {newTitleError && (
                <p id="new-task-error" className="mt-1.5 text-sm text-red-600" role="alert">
                  {newTitleError}
                </p>
              )}
            </form>

            <div className="mb-3 flex items-center justify-between gap-3">
              <div
                className="inline-flex rounded-xl bg-white p-1 ring-1 ring-slate-200"
                role="group"
                aria-label="Filter tasks"
              >
                {(["all", "open", "completed"] as Filter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    aria-pressed={filter === f}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      filter === f
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <p className="text-sm text-slate-500" aria-live="polite">
                <span className="font-semibold text-slate-900">{counts.open}</span> open
              </p>
            </div>

            {tasks.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center animate-fade-in">
                <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50">
                  <ClipboardList className="h-7 w-7 text-indigo-500" aria-hidden="true" />
                </span>
                <h2 className="text-base font-semibold text-slate-900">No tasks yet</h2>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  Your list is empty. Add your first task above and start checking things off.
                </p>
              </div>
            ) : visibleTasks.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No {filter} tasks to show.
              </p>
            ) : (
              <ul className="space-y-2.5" aria-label="Tasks">
                {visibleTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    busy={busyTaskIds.has(task.id)}
                    onToggle={handleToggle}
                    onSaveTitle={handleSaveTitle}
                    onDelete={setTaskToDelete}
                  />
                ))}
              </ul>
            )}
          </div>
        )}
      </main>

      {renameOpen && list && (
        <ListFormModal
          title="Rename list"
          submitLabel="Save name"
          initialName={list.name}
          busy={renaming}
          onSubmit={handleRename}
          onClose={() => setRenameOpen(false)}
        />
      )}
      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Delete this task?"
        message={taskToDelete ? `"${taskToDelete.title}" will be permanently removed.` : ""}
        confirmLabel="Delete task"
        busy={deletingTask}
        onConfirm={handleDeleteTask}
        onCancel={() => setTaskToDelete(null)}
      />
      <ConfirmDialog
        open={deleteListOpen}
        title="Delete this list?"
        message={`"${list?.name ?? "This list"}" and all ${pluralize(counts.total, "task")} inside it will be permanently deleted.`}
        confirmLabel="Delete list"
        busy={deletingList}
        onConfirm={handleDeleteList}
        onCancel={() => setDeleteListOpen(false)}
      />
    </div>
  );
}

function Stat({
  label,
  value,
  className = "text-slate-900",
}: {
  label: string;
  value: number;
  className?: string;
}) {
  return (
    <div className="rounded-xl bg-slate-50 py-3">
      <p className={`text-xl font-semibold tabular-nums ${className}`}>{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}
