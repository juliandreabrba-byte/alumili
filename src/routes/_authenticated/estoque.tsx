import { createFileRoute } from "@tanstack/react-router";
import { warehouseQuery } from "@/features/warehouse/data";
import { WarehousePage } from "@/features/warehouse/pages";
export const Route = createFileRoute("/_authenticated/estoque")({
  loader: ({ context }) => context.queryClient.ensureQueryData(warehouseQuery),
  head: () => ({
    meta: [
      { title: "Estoque | ALUMILI Almoxarifado" },
      {
        name: "description",
        content: "Estoque do almoxarifado ALUMILI: gestão prática e segura de materiais.",
      },
      { property: "og:title", content: "Estoque | ALUMILI" },
      { property: "og:description", content: "Gestão de estoque do almoxarifado ALUMILI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <WarehousePage view="estoque" />,
});
