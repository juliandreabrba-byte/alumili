import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AuthPage } from "@/features/warehouse/auth";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ALUMILI | Almoxarifado" },
      { name: "description", content: "Controle exclusivo do almoxarifado ALUMILI." },
      { property: "og:title", content: "ALUMILI | Almoxarifado" },
      {
        property: "og:description",
        content: "Gestão segura de estoque, materiais e movimentações.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});
function Index() {
  const navigate = useNavigate();
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) void navigate({ to: "/inicio" });
    });
  }, [navigate]);
  return <AuthPage />;
}
