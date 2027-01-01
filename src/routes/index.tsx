import { createFileRoute, redirect } from "@tanstack/react-router";
import { FullPageLoader } from "@/components/RouteGuards";
import { supabase } from "@/integrations/supabase/client";

// Email confirmation links land here: getSession() reads the sign-in from the address first.
export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "TaskFlow | To-Do Lists" },
      { name: "description", content: "A secure, responsive to-do list app." },
      { property: "og:title", content: "TaskFlow | To-Do Lists" },
      { property: "og:description", content: "A secure, responsive to-do list app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    throw redirect({ to: data.session ? "/dashboard" : "/login", replace: true });
  },
  pendingComponent: () => <FullPageLoader label="Loading…" />,
});
