import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  ListChecks,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Inbox,
} from "lucide-react";
import AppHeader from "@/components/AppHeader";
import ConfirmDialog from "@/components/ConfirmDialog";
import ListFormModal from "@/components/ListFormModal";
import Spinner from "@/components/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { createList, deleteList, describeError, fetchLists, renameList } from "@/lib/api";
import { formatDateTime, pluralize } from "@/lib/format";
import type { ListSummary } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Your lists | TaskFlow" },
      { name: "description", content: "See all your to-do lists and what is left to do." },
      { property: "og:title", content: "Your lists | TaskFlow" },
      { property: "og:description", content: "See all your to-do lists and what is left to do." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

type FormMode = { type: "create" } | { type: "rename"; list: ListSummary } | null;

function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [lists, setLists] = useState<ListSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<FormMode>(null);
  const [deleteTarget, setDeleteTarget] = useState<ListSummary | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setLists(await fetchLists());
    } catch (err) {
      setLoadError(describeError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(
    () =>
      lists.reduce(
        (acc, l) => ({
          tasks: acc.tasks + l.total,
          open: acc.open + l.open,
          completed: acc.completed + l.completed,
        }),
        { tasks: 0, open: 0, completed: 0 },
      ),
    [lists],
  );

  const displayName = user?.email?.split("@")[0] ?? "there";

  const handleCreate = async (name: string) => {
    setBusy(true);
    try {
      const list = await createList(name);
      setFormMode(null);
      toast.success(`List "${list.name}" created.`);
      await load();
    } catch (err) {
      toast.error(describeError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRename = async (name: string) => {
    if (formMode?.type !== "rename") return;
    setBusy(true);
    try {
      await renameList(formMode.list.id, name);
      setFormMode(null);
      toast.success("List renamed.");
      await load();
    } catch (err) {
      toast.error(describeError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteList(deleteTarget.id);
      toast.success(`"${deleteTarget.name}" and its tasks were deleted.`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(describeError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between animate-fade-in">
          <div>
            <p className="text-sm font-medium text-indigo-600">Dashboard</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Welcome back, <span className="capitalize">{displayName}</span>
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Here is an overview of everything on your plate.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormMode({ type: "create" })}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New list
          </button>
        </section>

        <section aria-label="Summary" className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard icon={ListChecks} label="Total lists" value={lists.length} tone="indigo" />
          <StatCard icon={Clock} label="Open tasks" value={stats.open} tone="amber" />
          <StatCard
            icon={CheckCircle2}
            label="Completed tasks"
            value={stats.completed}
            tone="emerald"
          />
        </section>

        <section aria-labelledby="lists-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="lists-heading" className="text-lg font-semibold text-slate-900">
              Your lists
            </h2>
          </div>

          {loading ? (
            <div
              className="flex items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-sm text-slate-500"
              role="status"
            >
              <Spinner className="h-5 w-5 text-indigo-600" /> Loading your lists…
            </div>
          ) : loadError ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-4 rounded-2xl border border-red-200 bg-red-50 p-8 text-center"
            >
              <AlertCircle className="h-10 w-10 text-red-500" aria-hidden="true" />
              <div>
                <p className="font-semibold text-red-800">We couldn’t load your lists</p>
                <p className="mt-1 text-sm text-red-700">{loadError}</p>
              </div>
              <button
                type="button"
                onClick={() => void load()}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-red-700 shadow-sm ring-1 ring-red-200 hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
              </button>
            </div>
          ) : lists.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center animate-fade-in">
              <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50">
                <Inbox className="h-7 w-7 text-indigo-500" aria-hidden="true" />
              </span>
              <h3 className="text-base font-semibold text-slate-900">No lists yet</h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Create your first list to start organising tasks, such as “Work projects” or
                “Weekend plans”.
              </p>
              <button
                type="button"
                onClick={() => setFormMode({ type: "create" })}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Create your first list
              </button>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {lists.map((list) => (
                <ListCard
                  key={list.id}
                  list={list}
                  onRename={() => setFormMode({ type: "rename", list })}
                  onDelete={() => setDeleteTarget(list)}
                />
              ))}
            </ul>
          )}
        </section>
      </main>

      {formMode?.type === "create" && (
        <ListFormModal
          title="Create a new list"
          submitLabel="Create list"
          busy={busy}
          onSubmit={handleCreate}
          onClose={() => setFormMode(null)}
        />
      )}
      {formMode?.type === "rename" && (
        <ListFormModal
          title="Rename list"
          submitLabel="Save name"
          initialName={formMode.list.name}
          busy={busy}
          onSubmit={handleRename}
          onClose={() => setFormMode(null)}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this list?"
        message={
          deleteTarget
            ? `"${deleteTarget.name}" and its ${pluralize(deleteTarget.total, "task")} will be permanently deleted. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete list"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

const TONES = {
  indigo: "bg-indigo-50 text-indigo-600",
  amber: "bg-amber-50 text-amber-600",
  emerald: "bg-emerald-50 text-emerald-600",
} as const;

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof ListChecks;
  label: string;
  value: number;
  tone: keyof typeof TONES;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${TONES[tone]}`}
      >
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-semibold tabular-nums text-slate-900" aria-live="polite">
          {value}
        </p>
      </div>
    </div>
  );
}

function ListCard({
  list,
  onRename,
  onDelete,
}: {
  list: ListSummary;
  onRename: () => void;
  onDelete: () => void;
}) {
  const percent = list.total === 0 ? 0 : Math.round((list.completed / list.total) * 100);
  return (
    <li className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md animate-fade-in">
      <div className="flex items-start justify-between gap-3">
        <Link
          to="/lists/$listId"
          params={{ listId: list.id }}
          className="min-w-0 flex-1 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <h3
            className="truncate text-base font-semibold text-slate-900 group-hover:text-indigo-700"
            title={list.name}
          >
            {list.name}
          </h3>
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onRename}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-label={`Rename list ${list.name}`}
            title="Rename"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            aria-label={`Delete list ${list.name}`}
            title="Delete"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <Metric label="Total" value={list.total} />
        <Metric label="Open" value={list.open} className="text-amber-600" />
        <Metric label="Done" value={list.completed} className="text-emerald-600" />
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-xs text-slate-500">
          <span>Progress</span>
          <span className="tabular-nums">{percent}%</span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${list.name} progress`}
        >
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 mt-5">
        <p className="text-xs text-slate-500">Updated {formatDateTime(list.updated_at)}</p>
        <Link
          to="/lists/$listId"
          params={{ listId: list.id }}
          className="inline-flex items-center gap-0.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 focus:outline-none focus-visible:underline"
        >
          Open <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </li>
  );
}

function Metric({
  label,
  value,
  className = "text-slate-900",
}: {
  label: string;
  value: number;
  className?: string;
}) {
  return (
    <div className="rounded-xl bg-slate-50 py-2.5">
      <p className={`text-lg font-semibold tabular-nums ${className}`}>{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}
