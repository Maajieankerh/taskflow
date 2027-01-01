import { useState, type FormEvent } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import Spinner from "./Spinner";
import { validateTaskTitle } from "../lib/validation";
import type { Task } from "../lib/types";

interface TaskItemProps {
  task: Task;
  busy: boolean;
  onToggle: (task: Task) => void;
  onSaveTitle: (task: Task, title: string) => Promise<boolean>;
  onDelete: (task: Task) => void;
}

export default function TaskItem({ task, busy, onToggle, onSaveTitle, onDelete }: TaskItemProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const startEdit = () => {
    setDraft(task.title);
    setEditError(null);
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
    setEditError(null);
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const problem = validateTaskTitle(draft);
    if (problem) {
      setEditError(problem);
      return;
    }
    if (draft.trim() === task.title) {
      cancelEdit();
      return;
    }
    setSaving(true);
    const ok = await onSaveTitle(task, draft.trim());
    setSaving(false);
    if (ok) setEditing(false);
  };

  const done = task.is_completed;

  return (
    <li
      className={`group flex items-start gap-3 rounded-xl border px-4 py-3 transition duration-200 animate-fade-in ${
        done
          ? "border-slate-200 bg-slate-50/70"
          : "border-slate-200 bg-white shadow-sm hover:border-indigo-200"
      }`}
      data-completed={done}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={done ? `Mark "${task.title}" as open` : `Mark "${task.title}" as completed`}
        onClick={() => onToggle(task)}
        disabled={busy}
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-50 ${
          done
            ? "border-emerald-500 bg-emerald-500 text-white hover:bg-emerald-600"
            : "border-slate-300 bg-white hover:border-indigo-500"
        }`}
      >
        {done && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />}
      </button>

      <div className="min-w-0 flex-1">
        {editing ? (
          <form onSubmit={handleSave} noValidate className="space-y-2">
            <label htmlFor={`edit-${task.id}`} className="sr-only">
              Edit task
            </label>
            <input
              id={`edit-${task.id}`}
              autoFocus
              value={draft}
              maxLength={320}
              onChange={(e) => {
                setDraft(e.target.value);
                if (editError) setEditError(null);
              }}
              onKeyDown={(e) => e.key === "Escape" && cancelEdit()}
              aria-invalid={Boolean(editError)}
              className={`w-full rounded-lg border bg-white px-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                editError
                  ? "border-red-400 focus:ring-red-200"
                  : "border-indigo-300 focus:ring-indigo-200"
              }`}
            />
            {editError && (
              <p className="text-xs text-red-600" role="alert">
                {editError}
              </p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? (
                  <Spinner className="h-3.5 w-3.5" />
                ) : (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Save
              </button>
              <button
                type="button"
                onClick={cancelEdit}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <p
              className={`break-words text-sm leading-6 ${
                done ? "text-slate-400 line-through decoration-slate-400" : "text-slate-800"
              }`}
            >
              {task.title}
            </p>
            {done && (
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                Completed
              </span>
            )}
          </>
        )}
      </div>

      {!editing && (
        <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition sm:opacity-60 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <button
            type="button"
            onClick={startEdit}
            disabled={busy}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
            aria-label={`Edit task "${task.title}"`}
            title="Edit"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task)}
            disabled={busy}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-50"
            aria-label={`Delete task "${task.title}"`}
            title="Delete"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </li>
  );
}
