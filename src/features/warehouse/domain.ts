import type { Database } from "@/integrations/supabase/types";
type Row<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
export type Material = Row<"materials">;
export type Movement = Row<"movements">;
export type Event = Row<"events">;
export type Replenishment = Row<"replenishments">;
export interface Warehouse {
  materials: Material[];
  movements: Movement[];
  events: Event[];
  replenishments: Replenishment[];
  categories: Row<"categories">[];
  units: Row<"units">[];
  suppliers: Row<"suppliers">[];
  profile: Row<"profiles"> | null;
}
export function stockStatus(quantity: number, minimum: number) {
  if (quantity === 0) return "zerado";
  if (quantity <= minimum / 2) return "critico";
  if (quantity <= minimum) return "baixo";
  return "normal";
}
export function calculateBalance(
  previous: number,
  quantity: number,
  kind: string,
  unit: string,
  expectedUnit: string,
  justification = "",
) {
  if (unit !== expectedUnit) throw new Error("Unidade incompatível");
  if (!Number.isFinite(quantity) || quantity < 0 || (kind !== "ajuste" && quantity === 0))
    throw new Error("Quantidade inválida");
  if (!["entrada", "saida", "ajuste"].includes(kind)) throw new Error("Tipo inválido");
  if (kind === "ajuste" && !justification.trim()) throw new Error("Informe a justificativa");
  const next =
    kind === "entrada" ? previous + quantity : kind === "saida" ? previous - quantity : quantity;
  if (next < 0) throw new Error("Estoque insuficiente");
  return next;
}
export const formatNumber = (n: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(n);
export const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(
    new Date(date.includes("T") ? date : `${date}T12:00:00`),
  );
export const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export function unitTotals(materials: Material[]) {
  return materials.reduce<Record<string, number>>((acc, m) => {
    acc[m.unit] = (acc[m.unit] ?? 0) + m.quantity;
    return acc;
  }, {});
}
