import { useState } from "react";
import { Check } from "lucide-react";

const SAMPLE_TASKS = [
  { id: 1, title: "Buy groceries", done: true },
  { id: 2, title: "Reply to the project email", done: false },
  { id: 3, title: "Book a dentist appointment", done: false },
  { id: 4, title: "Plan the weekend", done: false },
];

/** A try-it-out list for visitors. Nothing here is saved. */
export default function SampleListPreview() {
  const [tasks, setTasks] = useState(SAMPLE_TASKS);
  const completed = tasks.filter((task) => task.done).length;
  const percent = Math.round((completed / tasks.length) * 100);

  const toggle = (id: number) => {
    setTasks((items) =>
      items.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    );
  };

  return (
    <section
      aria-labelledby="sample-list-heading"
      className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-indigo-100 sm:p-8"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="sample-list-heading" className="text-lg font-semibold text-slate-900">
          Sample list
        </h2>
        <p className="text-sm text-slate-500">
          {completed} of {tasks.length} done
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="Sample list progress"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className="h-full rounded-full bg-emerald-500 transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ul className="mt-5 space-y-2">
        {tasks.map((task) => (
          <li key={task.id}>
            <button
              type="button"
              role="checkbox"
              aria-checked={task.done}
              onClick={() => toggle(task.id)}
              className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-indigo-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                  task.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300"
                }`}
              >
                {task.done && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              </span>
              <span
                className={`min-w-0 text-sm ${task.done ? "text-slate-400 line-through" : "text-slate-800"}`}
              >
                {task.title}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-slate-500">Tap a task to try it. Nothing here is saved.</p>
    </section>
  );
}
