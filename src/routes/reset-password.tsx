import { createFileRoute } from "@tanstack/react-router";
import { ResetPassword } from "@/features/warehouse/auth";
export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir senha | ALUMILI" },
      { name: "description", content: "Redefina sua senha de acesso ao ALUMILI." },
      { property: "og:title", content: "Redefinir senha | ALUMILI" },
      { property: "og:description", content: "Recuperação segura do acesso ao almoxarifado." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPassword,
});
