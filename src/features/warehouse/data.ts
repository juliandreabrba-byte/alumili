import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { Warehouse } from "./domain";
export const warehouseQuery = queryOptions({
  queryKey: ["warehouse"],
  staleTime: 15000,
  queryFn: async () => {
    const { data, error } = await supabase.rpc("warehouse_snapshot");
    if (error) throw new Error(error.message);
    return data as unknown as Warehouse;
  },
});
export async function warehouseMutation(
  action: "save_material" | "record_movement" | "save_replenishment",
  p: Record<string, unknown>,
) {
  const { error } = await supabase.rpc(action, { p: p as Json });
  if (error) throw new Error(error.message);
}
