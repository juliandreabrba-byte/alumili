import { createFileRoute } from "@tanstack/react-router";
import { warehouseQuery } from "@/features/warehouse/data";
import { WarehousePage } from "@/features/warehouse/pages";
export const Route = createFileRoute("/_authenticated/agenda")({
  loader: ({ context }) => context.queryClient.ensureQueryData(warehouseQuery),
  head: () => ({
    meta: [
      { title: "Agenda | ALUMILI Almoxarifado" },
      {
        name: "description",
        content: "Agenda do almoxarifado ALUMILI: gestão prática e segura de materiais.",
      },
      { property: "og:title", content: "Agenda | ALUMILI" },
      { property: "og:description", content: "Gestão de agenda do almoxarifado ALUMILI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <WarehousePage view="agenda" />,
});
