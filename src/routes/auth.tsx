import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/features/warehouse/auth";
export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { denied?: boolean } =>
    search["denied"] ? { denied: true } : {},
  head: () => ({
    meta: [
      { title: "Entrar | ALUMILI Almoxarifado" },
      { name: "description", content: "Acesso exclusivo do gestor ALUMILI." },
      { property: "og:title", content: "Entrar | ALUMILI" },
      { property: "og:description", content: "Acesso seguro ao almoxarifado." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => {
    const { denied } = Route.useSearch();
    return <AuthPage denied={denied ?? false} />;
  },
});
