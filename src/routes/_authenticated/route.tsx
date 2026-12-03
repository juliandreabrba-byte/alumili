import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw redirect({ to: "/auth" });
    const { data, error } = await supabase.rpc("is_manager");
    if (error || !data) throw redirect({ to: "/auth", search: { denied: true } });
  },
  component: Outlet,
});
