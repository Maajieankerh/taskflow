export function inputClass(hasError: boolean): string {
  return `w-full rounded-xl border bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 disabled:opacity-60 ${
    hasError
      ? "border-red-400 focus:ring-red-200"
      : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-200"
  }`;
}
