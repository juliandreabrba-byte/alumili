import { createFileRoute } from "@tanstack/react-router";
import { warehouseQuery } from "@/features/warehouse/data";
import { WarehousePage } from "@/features/warehouse/pages";
export const Route = createFileRoute("/_authenticated/contagem")({
  loader: ({ context }) => context.queryClient.ensureQueryData(warehouseQuery),
  head: () => ({
    meta: [
      { title: "Contagem de estoque | ALUMILI Almoxarifado" },
      {
        name: "description",
        content:
          "Contagem de estoque do almoxarifado ALUMILI: gestão prática e segura de materiais.",
      },
      { property: "og:title", content: "Contagem de estoque | ALUMILI" },
      {
        property: "og:description",
        content: "Gestão de contagem de estoque do almoxarifado ALUMILI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <WarehousePage view="contagem" />,
});
