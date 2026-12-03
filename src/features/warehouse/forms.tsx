import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Save } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { warehouseMutation } from "./data";
import {
  calculateBalance,
  formatNumber,
  todayLocal,
  type Warehouse,
  type Material,
  type Event,
  type Replenishment,
} from "./domain";
export type FormKind =
  | "material"
  | "entrada"
  | "saida"
  | "ajuste"
  | "reposicao"
  | "evento"
  | "categoria"
  | "unidade"
  | "fornecedor";
export interface FormRequest {
  kind: FormKind;
  material?: Material;
  event?: Event;
  replenishment?: Replenishment;
}
const labels: Record<FormKind, string> = {
  material: "Material",
  entrada: "Registrar entrada",
  saida: "Registrar saída",
  ajuste: "Contagem de estoque",
  reposicao: "Solicitar reposição",
  evento: "Compromisso",
  categoria: "Nova categoria",
  unidade: "Nova unidade",
  fornecedor: "Novo fornecedor",
};
function Field({
  label,
  name,
  type = "text",
  value = "",
  required = false,
  full = false,
  min,
}: {
  label: string;
  name: string;
  type?: string;
  value?: string | number;
  required?: boolean;
  full?: boolean;
  min?: number;
}) {
  return (
    <div className={`field ${full ? "full" : ""}`}>
      <label htmlFor={`form-${name}`}>
        {label}
        {required ? " *" : ""}
      </label>
      <input
        id={`form-${name}`}
        name={name}
        type={type}
        defaultValue={value}
        required={required}
        {...(type === "number" ? { step: "any", min: min ?? 0 } : {})}
      />
    </div>
  );
}
export function WarehouseForm({
  request,
  data,
  onClose,
}: {
  request: FormRequest | null;
  data: Warehouse;
  onClose: () => void;
}) {
  if (!request) return null;
  return (
    <FormBody
      key={`${request.kind}-${request.material?.id ?? request.event?.id ?? "new"}`}
      request={request}
      data={data}
      onClose={onClose}
    />
  );
}
function FormBody({
  request: r,
  data: d,
  onClose,
}: {
  request: FormRequest;
  data: Warehouse;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [materialId, setMaterialId] = useState(
    r.material?.id ?? r.replenishment?.material_id ?? "",
  );
  const [amount, setAmount] = useState("");
  const mat = d.materials.find((m) => m.id === materialId);
  const m = r.material;
  const e = r.event;
  const k = r.kind;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const f = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (k === "material") {
        await warehouseMutation("save_material", {
          ...f,
          minimum: Number(f["minimum"]),
          ...(m ? { id: m.id, active: m.active } : {}),
        });
      } else if (["entrada", "saida", "ajuste"].includes(k)) {
        if (!mat) throw new Error("Selecione um material");
        calculateBalance(
          mat.quantity,
          Number(f["quantity"]),
          k,
          mat.unit,
          mat.unit,
          String(f["notes"] ?? ""),
        );
        await warehouseMutation("record_movement", {
          ...f,
          kind: k,
          unit: mat.unit,
          quantity: Number(f["quantity"]),
          occurred_at: new Date(
            `${String(f["date"])}T${String(f["time"] ?? "12:00")}`,
          ).toISOString(),
        });
      } else if (k === "reposicao") {
        await warehouseMutation("save_replenishment", {
          ...f,
          quantity: Number(f["quantity"]),
          status: "pendente",
        });
      } else if (k === "evento") {
        const values = {
          title: String(f["title"]),
          description: String(f["description"]),
          date: String(f["date"]),
          time: String(f["time"]),
          category: String(f["category"]),
          status: String(f["status"]),
        };
        const { error } = e
          ? await supabase.from("events").update(values).eq("id", e.id)
          : await supabase.from("events").insert(values);
        if (error) throw error;
      } else {
        const result =
          k === "fornecedor"
            ? await supabase
                .from("suppliers")
                .insert({ name: String(f["name"]), contact: String(f["contact"]) })
            : k === "categoria"
              ? await supabase.from("categories").insert({ name: String(f["name"]) })
              : await supabase.from("units").insert({ name: String(f["name"]) });
        if (result.error) throw result.error;
      }
      await qc.invalidateQueries({ queryKey: ["warehouse"] });
      toast.success("Registro salvo com sucesso");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String(err.message)
            : "Não foi possível salvar.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v && !busy) onClose();
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{labels[k]}</DialogTitle>
          <DialogDescription>
            {k === "ajuste"
              ? "Registre a conferência física e a justificativa da diferença."
              : k === "material"
                ? "Informações do material no almoxarifado."
                : "Confira as informações antes de confirmar."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit}>
          <div className="form-scroll">
            <div className="field-grid">
              {k === "material" ? (
                <>
                  <Field label="Código" name="code" value={m?.code ?? ""} required />
                  <Field label="Nome do material" name="name" value={m?.name ?? ""} required />
                  <div className="field">
                    <label htmlFor="form-category">Categoria</label>
                    <select id="form-category" name="category" defaultValue={m?.category ?? ""}>
                      <option value="">Sem categoria</option>
                      {d.categories.map((c) => (
                        <option key={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="form-unit">Unidade *</label>
                    <select id="form-unit" name="unit" defaultValue={m?.unit ?? "un"} required>
                      {d.units.map((u) => (
                        <option key={u.id}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                  <Field
                    label="Estoque mínimo"
                    name="minimum"
                    type="number"
                    value={m?.minimum ?? 0}
                    required
                  />
                  <Field label="Localização" name="location" value={m?.location ?? ""} />
                  <div className="field full">
                    <label htmlFor="form-supplier">Fornecedor principal</label>
                    <select id="form-supplier" name="supplier" defaultValue={m?.supplier ?? ""}>
                      <option value="">Sem fornecedor</option>
                      {d.suppliers.map((s) => (
                        <option key={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <Field label="Descrição" name="description" value={m?.description ?? ""} full />
                  <div className="form-note col-span-full">
                    {m
                      ? `Saldo atual: ${formatNumber(m.quantity)} ${m.unit}.`
                      : "O material inicia com saldo zero."}{" "}
                    Registre as quantidades em Entradas ou Contagem de estoque.
                  </div>
                </>
              ) : ["entrada", "saida", "ajuste", "reposicao"].includes(k) ? (
                <>
                  <div className="field full">
                    <label htmlFor="form-material">Material *</label>
                    <select
                      id="form-material"
                      name="material_id"
                      value={materialId}
                      onChange={(e) => setMaterialId(e.target.value)}
                      required
                    >
                      <option value="">Selecione o material</option>
                      {d.materials
                        .filter((m) => m.active)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.code} — {m.name} ({m.unit})
                          </option>
                        ))}
                    </select>
                  </div>
                  {mat && (
                    <div className="form-note col-span-full">
                      Saldo disponível:{" "}
                      <strong>
                        {formatNumber(mat.quantity)} {mat.unit}
                      </strong>
                      {k === "ajuste" && amount !== "" && (
                        <>
                          <br />
                          Diferença: {formatNumber(Number(amount) - mat.quantity)} {mat.unit}
                        </>
                      )}
                    </div>
                  )}
                  <div className="field">
                    <label htmlFor="form-quantity">
                      {k === "ajuste"
                        ? "Quantidade física"
                        : k === "reposicao"
                          ? "Quantidade desejada"
                          : k === "entrada"
                            ? "Quantidade recebida"
                            : "Quantidade retirada"}{" "}
                      *
                    </label>
                    <input
                      id="form-quantity"
                      name="quantity"
                      type="number"
                      step="any"
                      min={k === "ajuste" ? 0 : 0.001}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Unidade</label>
                    <input readOnly value={mat?.unit ?? "—"} />
                  </div>
                  {k === "reposicao" ? (
                    <>
                      <div className="field">
                        <label htmlFor="form-supplier">Fornecedor</label>
                        <select id="form-supplier" name="supplier">
                          <option value="">Não definido</option>
                          {d.suppliers.map((s) => (
                            <option key={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </div>
                      <Field label="Previsão de compra" name="expected_date" type="date" />
                    </>
                  ) : (
                    <>
                      <Field
                        label={
                          k === "entrada"
                            ? "Data do recebimento"
                            : k === "saida"
                              ? "Data da retirada"
                              : "Data da contagem"
                        }
                        name="date"
                        type="date"
                        value={todayLocal()}
                        required
                      />
                      <Field
                        label="Horário"
                        name="time"
                        type="time"
                        value={new Date().toTimeString().slice(0, 5)}
                        required
                      />
                      {k !== "ajuste" && (
                        <>
                          <Field
                            label={k === "entrada" ? "Fornecedor" : "Destino ou finalidade"}
                            name="party"
                            value={k === "entrada" ? (mat?.supplier ?? "") : ""}
                            required={k === "saida"}
                          />
                          {k === "entrada" && (
                            <>
                              <Field label="Nota fiscal ou pedido" name="reference" />
                              <div className="field full">
                                <label htmlFor="form-replenishment">
                                  Solicitação de reposição relacionada
                                </label>
                                <select
                                  id="form-replenishment"
                                  name="replenishment_id"
                                  defaultValue={r.replenishment?.id ?? ""}
                                >
                                  <option value="">Nenhuma solicitação</option>
                                  {d.replenishments
                                    .filter(
                                      (x) =>
                                        x.material_id === materialId && x.status !== "recebida",
                                    )
                                    .map((x) => (
                                      <option key={x.id} value={x.id}>
                                        {formatNumber(x.quantity)} {mat?.unit} ·{" "}
                                        {x.supplier || "Sem fornecedor"}
                                      </option>
                                    ))}
                                </select>
                              </div>
                            </>
                          )}
                        </>
                      )}
                      <Field
                        label={k === "ajuste" ? "Justificativa" : "Observações"}
                        name="notes"
                        required={k === "ajuste"}
                        full
                      />
                    </>
                  )}
                </>
              ) : k === "evento" ? (
                <>
                  <Field label="Título" name="title" value={e?.title ?? ""} required full />
                  <Field label="Descrição" name="description" value={e?.description ?? ""} full />
                  <Field
                    label="Data"
                    name="date"
                    type="date"
                    value={e?.date ?? todayLocal()}
                    required
                  />
                  <Field
                    label="Horário"
                    name="time"
                    type="time"
                    value={e?.time ?? "09:00"}
                    required
                  />
                  <div className="field">
                    <label htmlFor="form-category">Categoria</label>
                    <select
                      id="form-category"
                      name="category"
                      defaultValue={e?.category ?? "Lembrete"}
                    >
                      {[
                        "Chegada de mercadorias",
                        "Entrega de fornecedor",
                        "Conferência",
                        "Inventário",
                        "Reposição",
                        "Lembrete",
                        "Tarefa",
                      ].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="form-status">Status</label>
                    <select id="form-status" name="status" defaultValue={e?.status ?? "pendente"}>
                      <option value="pendente">Pendente</option>
                      <option value="em andamento">Em andamento</option>
                      <option value="concluido">Concluído</option>
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <Field label="Nome" name="name" required full />
                  {k === "fornecedor" && <Field label="Contato" name="contact" full />}
                </>
              )}
            </div>
          </div>
          {error && (
            <p className="error-message mt-4" role="alert">
              {error}
            </p>
          )}
          <div className="actions justify-end mt-6">
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              <Save />
              {busy ? "Salvando…" : "Confirmar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
