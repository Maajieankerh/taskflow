import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckSquare, ListChecks, Lock, TrendingUp } from "lucide-react";
import SampleListPreview from "@/components/SampleListPreview";
import { useAuth } from "@/context/AuthContext";

const TITLE = "TaskFlow | Simple to-do lists";
const DESCRIPTION = "Make lists, tick off tasks and see your progress with TaskFlow.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});

const FEATURES = [
  {
    icon: ListChecks,
    title: "Lists for everything",
    text: "Keep work, shopping and plans apart, each in its own list.",
  },
  {
    icon: TrendingUp,
    title: "See your progress",
    text: "Open and completed counts show what is left to do.",
  },
  {
    icon: Lock,
    title: "Private to you",
    text: "Your lists are tied to your account. Other users cannot see them.",
  },
];

const PRIMARY_LINK =
  "inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";
const SECONDARY_LINK =
  "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";

function HomePage() {
  const { session, loading } = useAuth();
  // Hidden until the session is known, so signed-in people never see "Log in" flash.
  const visibility = loading ? "invisible" : "";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/60">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-sm">
            <CheckSquare className="h-5 w-5 text-white" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight text-slate-900">TaskFlow</span>
        </div>
        <nav className={`flex items-center gap-4 text-sm font-semibold ${visibility}`}>
          {session ? (
            <Link to="/dashboard" className="text-indigo-600 hover:text-indigo-700">
              My lists
            </Link>
          ) : (
            <>
              <Link to="/login" className="text-slate-700 hover:text-slate-900">
                Log in
              </Link>
              <Link to="/signup" className="text-indigo-600 hover:text-indigo-700">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <section className="grid items-center gap-12 py-10 lg:grid-cols-2 lg:py-16">
          <div className="animate-fade-in">
            <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
              Get it out of your head and <span className="text-indigo-600">onto a list.</span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-slate-600">
              TaskFlow is a simple place to make lists, tick off tasks and see how far you have
              come.
            </p>
            <div className={`mt-8 flex flex-wrap gap-3 ${visibility}`}>
              {session ? (
                <Link to="/dashboard" className={PRIMARY_LINK}>
                  Go to my lists
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link to="/signup" className={PRIMARY_LINK}>
                    Create free account
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link to="/login" className={SECONDARY_LINK}>
                    I have an account
                  </Link>
                </>
              )}
            </div>
          </div>
          <SampleListPreview />
        </section>

        <ul className="grid gap-4 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <Icon className="h-6 w-6 text-indigo-600" aria-hidden="true" />
              <h2 className="mt-4 font-semibold text-slate-900">{title}</h2>
              <p className="mt-1.5 text-sm text-slate-600">{text}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
