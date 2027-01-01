import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { FullPageLoader, ProtectedRoute } from "@/components/RouteGuards";
import { supabase } from "@/integrations/supabase/client";

// Browser only: the signed-in session lives in the browser.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login", replace: true });
  },
  pendingComponent: () => <FullPageLoader label="Checking your session…" />,
  // Also reacts to signing out or an expired session while a page is open.
  component: () => (
    <ProtectedRoute>
      <Outlet />
    </ProtectedRoute>
  ),
});
