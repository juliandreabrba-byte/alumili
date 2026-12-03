import { useState, type FormEvent } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Plus,
  Search,
  Pencil,
  Power,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Trash2,
  FileDown,
  Download,
  Save,
  Package,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { warehouseQuery, warehouseMutation } from "./data";
import { Dashboard, Empty, Status, MovementTable } from "./dashboard";
import { WarehouseForm, type FormRequest } from "./forms";
import {
  todayLocal,
  stockStatus,
  formatNumber,
  dateLabel,
  unitTotals,
  type Warehouse,
  type Material,
  type Event,
} from "./domain";
import { exportExcel, exportPDF } from "./reports";
export type View =
  | "inicio"
  | "estoque"
  | "entradas"
  | "saidas"
  | "contagem"
  | "reposicao"
  | "agenda"
  | "historico"
  | "relatorios"
  | "configuracoes";
const titles: Record<View, string> = {
  inicio: "Visão geral",
  estoque: "Estoque",
  entradas: "Entradas de materiais",
  saidas: "Saídas de materiais",
  contagem: "Contagem de estoque",
  reposicao: "Reposição",
  agenda: "Agenda do almoxarifado",
  historico: "Histórico de movimentações",
  relatorios: "Relatórios",
  configuracoes: "Configurações",
};
const descriptions: Record<View, string> = {
  inicio: "Acompanhe o almoxarifado e mantenha tudo em dia.",
  estoque: "Todos os materiais, saldos e localizações em um só lugar.",
  entradas: "Acompanhe os recebimentos e registre novos materiais no estoque.",
  saidas: "Controle as retiradas e o destino de cada material.",
  contagem: "Confira os materiais e mantenha os saldos atualizados.",
  reposicao: "Planeje suas compras e acompanhe as solicitações.",
  agenda: "Organize os compromissos e a rotina do almoxarifado.",
  historico: "Registro completo e preservado de todas as movimentações.",
  relatorios: "Consulte os resultados e exporte os dados do almoxarifado.",
  configuracoes: "Gerencie seu perfil e os cadastros do almoxarifado.",
};
export function WarehousePage({ view }: { view: View }) {
  const { data } = useSuspenseQuery(warehouseQuery);
  const [form, setForm] = useState<FormRequest | null>(null);
  const [connected, setConnected] = useState(false);
  const qc = useQueryClient();
  useWarehouseRealtime(qc, setConnected);
  return (
    <main className="main-content">
      <div className="page-intro">
        <div>
          <h1>{titles[view]}</h1>
          <p>{descriptions[view]}</p>
        </div>
        <div className="actions">
          {view === "inicio" ? (
            <>
              <Button variant="outline" onClick={() => setForm({ kind: "saida" })}>
                <ArrowUpFromLine />
                Registrar saída
              </Button>
              <Button onClick={() => setForm({ kind: "entrada" })}>
                <ArrowDownToLine />
                Registrar entrada
              </Button>
            </>
          ) : ["estoque", "entradas", "saidas", "contagem", "reposicao", "agenda"].includes(
              view,
            ) ? (
            <Button
              onClick={() =>
                setForm({
                  kind:
                    view === "estoque"
                      ? "material"
                      : view === "entradas"
                        ? "entrada"
                        : view === "saidas"
                          ? "saida"
                          : view === "contagem"
                            ? "ajuste"
                            : view === "reposicao"
                              ? "reposicao"
                              : "evento",
                })
              }
            >
              <Plus />
              {view === "estoque"
                ? "Novo material"
                : view === "entradas"
                  ? "Registrar entrada"
                  : view === "saidas"
                    ? "Registrar saída"
                    : view === "contagem"
                      ? "Nova contagem"
                      : view === "reposicao"
                        ? "Solicitar reposição"
                        : "Novo compromisso"}
            </Button>
          ) : null}
        </div>
      </div>
      {view === "inicio" ? (
        <Dashboard data={data} open={setForm} />
      ) : view === "estoque" || view === "contagem" ? (
        <Stock data={data} counting={view === "contagem"} open={setForm} />
      ) : view === "entradas" || view === "saidas" || view === "historico" ? (
        <MovementList view={view} data={data} />
      ) : view === "reposicao" ? (
        <Replenishments data={data} open={setForm} />
      ) : view === "agenda" ? (
        <Agenda data={data} open={setForm} />
      ) : view === "relatorios" ? (
        <Reports data={data} />
      ) : (
        <Settings data={data} open={setForm} />
      )}
      <footer className="footer">
        <span>ALUMILI | Almoxarifado</span>
        <span className={connected ? "live" : ""}>
          {connected ? "Atualizado em tempo real" : "Conectando atualizações…"}
        </span>
      </footer>
      <WarehouseForm request={form} data={data} onClose={() => setForm(null)} />
    </main>
  );
}
import { useEffect } from "react";
import type { QueryClient } from "@tanstack/react-query";
function useWarehouseRealtime(qc: QueryClient, setConnected: (v: boolean) => void) {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;
    let wasSubscribed = false;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void qc.invalidateQueries({ queryKey: ["warehouse"] }), 150);
    };
    void supabase.auth.getUser().then(({ data }) => {
      if (disposed || !data.user) return;
      channel = supabase
        .channel(`warehouse-${data.user.id}`, { config: { private: true } })
        .on("broadcast", { event: "warehouse-refresh" }, refresh);
      channel.subscribe((status) => {
        if (disposed) return;
        setConnected(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") {
          const state = qc.getQueryState(["warehouse"]);
          if (
            wasSubscribed ||
            (state && Date.now() - state.dataUpdatedAt > 10000 && state.fetchStatus !== "fetching")
          )
            refresh();
          wasSubscribed = true;
        }
      });
    });
    return () => {
      disposed = true;
      clearTimeout(timer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [qc, setConnected]);
}
function Filters({
  search,
  setSearch,
  children,
}: {
  search: string;
  setSearch: (s: string) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="toolbar">
      <div className="search-wrap">
        <Search />
        <input
          className="filter-input"
          aria-label="Pesquisar"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Pesquisar material…"
        />
      </div>
      {children}
    </div>
  );
}
function Stock({
  data: d,
  counting,
  open,
}: {
  data: Warehouse;
  counting: boolean;
  open: (r: FormRequest) => void;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [active, setActive] = useState("active");
  const [confirm, setConfirm] = useState<Material | null>(null);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const rows = d.materials.filter(
    (m) =>
      (active === "all" || m.active === (active === "active")) &&
      `${m.name} ${m.code}`.toLowerCase().includes(search.toLowerCase()) &&
      (!category || m.category === category) &&
      (!status || stockStatus(m.quantity, m.minimum) === status),
  );
  async function deactivate() {
    if (!confirm) return;
    setBusy(true);
    try {
      await warehouseMutation("save_material", { ...confirm, active: !confirm.active });
      await qc.invalidateQueries({ queryKey: ["warehouse"] });
      setConfirm(null);
      toast.success("Material atualizado");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao atualizar");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="section-box">
      <Filters search={search} setSearch={setSearch}>
        <select
          className="filter-input"
          aria-label="Filtrar categoria"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Todas as categorias</option>
          {d.categories.map((c) => (
            <option key={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          className="filter-input"
          aria-label="Filtrar estoque"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">Todos os status</option>
          <option value="normal">Normal</option>
          <option value="baixo">Baixo</option>
          <option value="critico">Crítico</option>
          <option value="zerado">Zerado</option>
        </select>
        <select
          className="filter-input"
          aria-label="Materiais ativos"
          value={active}
          onChange={(e) => setActive(e.target.value)}
        >
          <option value="active">Ativos</option>
          <option value="inactive">Desativados</option>
          <option value="all">Todos</option>
        </select>
      </Filters>
      {rows.length ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>CÓDIGO</th>
                <th>MATERIAL</th>
                <th>CATEGORIA</th>
                <th>QUANTIDADE</th>
                <th>MÍNIMO</th>
                <th>LOCALIZAÇÃO</th>
                <th>STATUS</th>
                <th>AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id}>
                  <td>{m.code}</td>
                  <td>
                    <strong>{m.name}</strong>
                    <small>{m.description}</small>
                  </td>
                  <td>{m.category || "—"}</td>
                  <td>
                    <strong>{formatNumber(m.quantity)}</strong> {m.unit}
                  </td>
                  <td>
                    {formatNumber(m.minimum)} {m.unit}
                  </td>
                  <td>{m.location || "—"}</td>
                  <td>
                    {m.active ? (
                      <Status value={stockStatus(m.quantity, m.minimum)} />
                    ) : (
                      <span className="text-muted-foreground">Desativado</span>
                    )}
                  </td>
                  <td>
                    <div className="actions">
                      {counting ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!m.active}
                          onClick={() => open({ kind: "ajuste", material: m })}
                        >
                          Conferir
                        </Button>
                      ) : (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Editar material"
                            aria-label={`Editar ${m.name}`}
                            onClick={() => open({ kind: "material", material: m })}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={m.active ? "Desativar material" : "Reativar material"}
                            aria-label={`${m.active ? "Desativar" : "Reativar"} ${m.name}`}
                            onClick={() => setConfirm(m)}
                          >
                            <Power />
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          icon={Package}
          title={d.materials.length ? "Nenhum material encontrado" : "Seu estoque começa aqui"}
          description={
            d.materials.length
              ? "Ajuste os filtros para encontrar o material."
              : "Cadastre o primeiro material para organizar seu almoxarifado."
          }
        >
          <Button variant="outline" size="sm" onClick={() => open({ kind: "material" })}>
            <Plus />
            Cadastrar material
          </Button>
        </Empty>
      )}
      <div className="px-5 py-3 text-[11px] text-muted-foreground border-t border-border">
        {rows.length} materiais · Quantidades apresentadas na unidade de cada material
      </div>
      <Dialog open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirm?.active ? "Desativar" : "Reativar"} material?</DialogTitle>
            <DialogDescription>
              {confirm?.name}. O histórico e o saldo serão preservados.
            </DialogDescription>
          </DialogHeader>
          <div className="actions justify-end">
            <Button variant="outline" onClick={() => setConfirm(null)}>
              Cancelar
            </Button>
            <Button disabled={busy} onClick={deactivate}>
              Confirmar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
function MovementList({
  view,
  data: d,
}: {
  view: "entradas" | "saidas" | "historico";
  data: Warehouse;
}) {
  const [search, setSearch] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [type, setType] = useState("");
  const [party, setParty] = useState("");
  const [page, setPage] = useState(0);
  const filtered = d.movements.filter((x) => {
    const m = d.materials.find((m) => m.id === x.material_id);
    const date = new Date(x.occurred_at).toLocaleDateString("sv-SE");
    return (
      (view === "historico" || x.kind === (view === "entradas" ? "entrada" : "saida")) &&
      (!type || x.kind === type) &&
      `${m?.name} ${m?.code}`.toLowerCase().includes(search.toLowerCase()) &&
      (!start || date >= start) &&
      (!end || date <= end) &&
      x.party.toLowerCase().includes(party.toLowerCase())
    );
  });
  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / 20) - 1));
  return (
    <section className="section-box">
      <Filters search={search} setSearch={setSearch}>
        <input
          className="filter-input"
          aria-label="Data inicial"
          type="date"
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
        <input
          className="filter-input"
          aria-label="Data final"
          type="date"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
        />
        {view === "historico" && (
          <select
            className="filter-input"
            aria-label="Tipo de movimentação"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">Todos os tipos</option>
            <option value="entrada">Entrada</option>
            <option value="saida">Saída</option>
            <option value="ajuste">Ajuste</option>
          </select>
        )}
        <input
          className="filter-input"
          aria-label="Fornecedor ou destino"
          placeholder="Fornecedor / destino"
          value={party}
          onChange={(e) => setParty(e.target.value)}
        />
      </Filters>
      <MovementTable rows={filtered.slice(currentPage * 20, currentPage * 20 + 20)} data={d} />
      <div className="flex justify-between items-center px-5 py-3 border-t border-border text-xs text-muted-foreground">
        <span>{filtered.length} registros</span>
        <div className="actions">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Página anterior"
            disabled={currentPage === 0}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft />
          </Button>
          {currentPage + 1}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Próxima página"
            disabled={(currentPage + 1) * 20 >= filtered.length}
            onClick={() => setPage(currentPage + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </section>
  );
}
function Replenishments({ data: d, open }: { data: Warehouse; open: (r: FormRequest) => void }) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("");
  const low = d.materials.filter((m) => m.active && m.quantity <= m.minimum);
  async function mark(id: string) {
    try {
      await warehouseMutation("save_replenishment", { id, status: "solicitada" });
      await qc.invalidateQueries({ queryKey: ["warehouse"] });
      toast.success("Reposição marcada como solicitada");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao atualizar");
    }
  }
  return (
    <>
      <section className="section-box mb-6">
        <div className="section-head">
          <h2>
            <TriangleAlert className="text-warning" />
            Materiais que precisam de reposição
          </h2>
          <span className="text-xs text-muted-foreground">{low.length} materiais</span>
        </div>
        {low.length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>MATERIAL</th>
                  <th>DISPONÍVEL</th>
                  <th>ESTOQUE MÍNIMO</th>
                  <th>STATUS</th>
                  <th>AÇÃO</th>
                </tr>
              </thead>
              <tbody>
                {low.map((m) => (
                  <tr key={m.id}>
                    <td>
                      {m.name}
                      <small>{m.code}</small>
                    </td>
                    <td>
                      {formatNumber(m.quantity)} {m.unit}
                    </td>
                    <td>
                      {formatNumber(m.minimum)} {m.unit}
                    </td>
                    <td>
                      <Status value={stockStatus(m.quantity, m.minimum)} />
                    </td>
                    <td>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => open({ kind: "reposicao", material: m })}
                      >
                        <Plus />
                        Solicitar
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="Estoque sem alertas"
            description="Não há materiais abaixo do estoque mínimo."
          />
        )}
      </section>
      <section className="section-box">
        <div className="section-head">
          <h2>Solicitações de reposição</h2>
          <select
            className="filter-input"
            aria-label="Status da reposição"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">Todos os status</option>
            <option value="pendente">Pendente</option>
            <option value="solicitada">Solicitada</option>
            <option value="recebida">Recebida</option>
          </select>
        </div>
        {d.replenishments.filter((r) => !filter || r.status === filter).length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>MATERIAL</th>
                  <th>QUANTIDADE</th>
                  <th>FORNECEDOR</th>
                  <th>PREVISÃO</th>
                  <th>STATUS</th>
                  <th>AÇÃO</th>
                </tr>
              </thead>
              <tbody>
                {d.replenishments
                  .filter((r) => !filter || r.status === filter)
                  .map((r) => {
                    const m = d.materials.find((m) => m.id === r.material_id);
                    return (
                      <tr key={r.id}>
                        <td>{m?.name}</td>
                        <td>
                          {formatNumber(r.quantity)} {m?.unit}
                        </td>
                        <td>{r.supplier || "—"}</td>
                        <td>{r.expected_date ? dateLabel(r.expected_date) : "—"}</td>
                        <td>
                          <Status value={r.status} />
                        </td>
                        <td>
                          <div className="actions">
                            {r.status === "pendente" && (
                              <Button size="sm" variant="outline" onClick={() => mark(r.id)}>
                                Marcar solicitada
                              </Button>
                            )}
                            {r.status !== "recebida" && m && (
                              <Button
                                size="sm"
                                onClick={() =>
                                  open({ kind: "entrada", material: m, replenishment: r })
                                }
                              >
                                <ArrowDownToLine />
                                Receber
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="Nenhuma solicitação"
            description="As reposições solicitadas aparecerão aqui."
          />
        )}
      </section>
    </>
  );
}
function Agenda({ data: d, open }: { data: Warehouse; open: (r: FormRequest) => void }) {
  const [cursor, setCursor] = useState(() => new Date());
  const [mode, setMode] = useState<"month" | "week">("month");
  const [remove, setRemove] = useState<Event | null>(null);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const year = cursor.getFullYear(),
    month = cursor.getMonth();
  const first =
    mode === "month"
      ? new Date(year, month, 1)
      : new Date(year, month, cursor.getDate() - cursor.getDay());
  const start = new Date(first);
  if (mode === "month") start.setDate(1 - first.getDay());
  const count =
    mode === "week"
      ? 7
      : Math.ceil((new Date(year, month + 1, 0).getDate() + first.getDay()) / 7) * 7;
  const days = Array.from({ length: count }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
  function move(step: number) {
    const n = new Date(cursor);
    if (mode === "month") n.setMonth(n.getMonth() + step, 1);
    else n.setDate(n.getDate() + step * 7);
    setCursor(n);
  }
  async function deleteEvent() {
    if (!remove) return;
    setBusy(true);
    const { error } = await supabase.from("events").delete().eq("id", remove.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      setRemove(null);
      await qc.invalidateQueries({ queryKey: ["warehouse"] });
      toast.success("Compromisso excluído");
    }
  }
  return (
    <>
      <section className="section-box">
        <div className="section-head flex-wrap">
          <div className="actions">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Período anterior"
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </Button>
            <h2 className="capitalize">
              {cursor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Próximo período"
              onClick={() => move(1)}
            >
              <ChevronRight />
            </Button>
            <Button size="sm" variant="outline" onClick={() => setCursor(new Date())}>
              Hoje
            </Button>
          </div>
          <div className="actions">
            <Button
              size="sm"
              variant={mode === "month" ? "default" : "outline"}
              onClick={() => setMode("month")}
            >
              Mês
            </Button>
            <Button
              size="sm"
              variant={mode === "week" ? "default" : "outline"}
              onClick={() => setMode("week")}
            >
              Semana
            </Button>
          </div>
        </div>
        <div className="calendar-grid">
          {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((x) => (
            <div className="calendar-label" key={x}>
              {x}
            </div>
          ))}
          {days.map((day) => {
            const key = day.toLocaleDateString("sv-SE");
            return (
              <div className={`calendar-day ${key === todayLocal() ? "today" : ""}`} key={key}>
                <span
                  className={`day-number ${day.getMonth() !== month ? "text-muted-foreground" : ""}`}
                >
                  {day.getDate()}
                </span>
                {d.events
                  .filter((e) => e.date === key)
                  .map((e) => (
                    <Button
                      key={e.id}
                      variant="ghost"
                      className="calendar-event"
                      onClick={() => open({ kind: "evento", event: e })}
                    >
                      {e.time.slice(0, 5)} {e.title}
                    </Button>
                  ))}
              </div>
            );
          })}
        </div>
      </section>
      <section className="section-box mt-6">
        <div className="section-head">
          <h2>
            <CalendarDays />
            Compromissos do período
          </h2>
        </div>
        {d.events.filter(
          (e) =>
            e.date >= (days[0]?.toLocaleDateString("sv-SE") ?? "") &&
            e.date <= (days.at(-1)?.toLocaleDateString("sv-SE") ?? ""),
        ).length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>COMPROMISSO</th>
                  <th>DATA / HORA</th>
                  <th>CATEGORIA</th>
                  <th>STATUS</th>
                  <th>AÇÕES</th>
                </tr>
              </thead>
              <tbody>
                {d.events
                  .filter(
                    (e) =>
                      e.date >= (days[0]?.toLocaleDateString("sv-SE") ?? "") &&
                      e.date <= (days.at(-1)?.toLocaleDateString("sv-SE") ?? ""),
                  )
                  .map((e) => (
                    <tr key={e.id}>
                      <td>
                        <strong>{e.title}</strong>
                        <small>{e.description}</small>
                      </td>
                      <td>
                        {dateLabel(e.date)} · {e.time.slice(0, 5)}
                      </td>
                      <td>{e.category}</td>
                      <td>
                        <Status value={e.status} />
                      </td>
                      <td>
                        <div className="actions">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Editar compromisso"
                            aria-label={`Editar ${e.title}`}
                            onClick={() => open({ kind: "evento", event: e })}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Excluir compromisso"
                            aria-label={`Excluir ${e.title}`}
                            onClick={() => setRemove(e)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon={CalendarDays} title="Nenhum compromisso neste período" />
        )}
      </section>
      <Dialog open={!!remove} onOpenChange={(v) => !v && setRemove(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir compromisso?</DialogTitle>
            <DialogDescription>{remove?.title}. Esta ação não pode ser desfeita.</DialogDescription>
          </DialogHeader>
          <div className="actions justify-end">
            <Button variant="outline" onClick={() => setRemove(null)}>
              Cancelar
            </Button>
            <Button disabled={busy} variant="destructive" onClick={deleteEvent}>
              Excluir
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
const reportNames = [
  "Estoque atual",
  "Entradas por período",
  "Saídas por período",
  "Mais movimentados",
  "Necessidade de reposição",
  "Histórico de ajustes",
  "Evolução do estoque",
];
function Reports({ data: d }: { data: Warehouse }) {
  const [report, setReport] = useState("Estoque atual");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [busy, setBusy] = useState(false);
  const moves = d.movements.filter((x) => {
    const date = new Date(x.occurred_at).toLocaleDateString("sv-SE");
    return (!start || date >= start) && (!end || date <= end);
  });
  let rows: Record<string, string | number>[] = [];
  if (report === "Estoque atual" || report === "Necessidade de reposição")
    rows = d.materials
      .filter((m) => m.active && (report === "Estoque atual" || m.quantity <= m.minimum))
      .map((m) => ({
        Código: m.code,
        Material: m.name,
        Categoria: m.category,
        Quantidade: m.quantity,
        Unidade: m.unit,
        Mínimo: m.minimum,
        Localização: m.location,
        Status: stockStatus(m.quantity, m.minimum),
      }));
  else if (report === "Mais movimentados") {
    rows = d.materials
      .map((m) => ({
        Material: m.name,
        Movimentações: moves.filter((x) => x.material_id === m.id).length,
        "Quantidade movimentada": moves
          .filter((x) => x.material_id === m.id)
          .reduce((a, x) => a + Math.abs(x.quantity), 0),
        Unidade: m.unit,
      }))
      .filter((x) => x["Movimentações"] > 0)
      .sort((a, b) => b["Movimentações"] - a["Movimentações"]);
  } else
    rows = moves
      .filter(
        (x) =>
          report === "Evolução do estoque" ||
          x.kind ===
            (report === "Entradas por período"
              ? "entrada"
              : report === "Saídas por período"
                ? "saida"
                : "ajuste"),
      )
      .map((x) => ({
        Material: d.materials.find((m) => m.id === x.material_id)?.name ?? "",
        Tipo: x.kind,
        Quantidade: x.quantity,
        Unidade: x.unit,
        "Saldo anterior": x.previous_balance,
        "Saldo posterior": x.new_balance,
        Data: dateLabel(x.occurred_at),
        "Fornecedor / destino": x.party,
        "Justificativa / observações": x.notes,
      }));
  async function download(kind: string) {
    setBusy(true);
    try {
      if (kind === "excel") await exportExcel(rows, report);
      else await exportPDF(rows, report);
      toast.success("Relatório exportado");
    } catch {
      toast.error("Não foi possível exportar o relatório.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="section-box">
      <div className="report-options">
        {reportNames.map((x) => (
          <Button
            key={x}
            variant={report === x ? "default" : "outline"}
            size="sm"
            onClick={() => setReport(x)}
          >
            {x}
          </Button>
        ))}
      </div>
      <div className="toolbar justify-between">
        <div className="actions">
          <input
            type="date"
            aria-label="Início do relatório"
            className="filter-input"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            disabled={["Estoque atual", "Necessidade de reposição"].includes(report)}
          />
          <input
            type="date"
            aria-label="Fim do relatório"
            className="filter-input"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            disabled={["Estoque atual", "Necessidade de reposição"].includes(report)}
          />
        </div>
        <div className="actions">
          <Button
            size="sm"
            variant="outline"
            disabled={busy || !rows.length}
            onClick={() => download("excel")}
          >
            <Download />
            Excel
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy || !rows.length}
            onClick={() => download("pdf")}
          >
            <FileDown />
            PDF
          </Button>
        </div>
      </div>
      <div className="section-head">
        <h2>{report}</h2>
        <span className="text-xs text-muted-foreground">{rows.length} registros</span>
      </div>
      {rows[0] ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                {Object.keys(rows[0]).map((k) => (
                  <th key={k}>{k.toUpperCase()}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  {Object.values(r).map((v, j) => (
                    <td key={j}>{typeof v === "number" ? formatNumber(v) : v || "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title="Nenhum dado para este relatório"
          description="Os relatórios serão preenchidos com os registros do almoxarifado."
        />
      )}
      {report === "Estoque atual" && (
        <div className="px-6 py-4 border-t border-border text-xs text-muted-foreground">
          Totais por unidade:{" "}
          {Object.entries(unitTotals(d.materials.filter((m) => m.active)))
            .map(([u, q]) => `${formatNumber(q)} ${u}`)
            .join(" · ") || "Sem materiais"}
        </div>
      )}
    </section>
  );
}
function Settings({ data: d, open }: { data: Warehouse; open: (r: FormRequest) => void }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  async function profile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      return;
    }
    const { error } = await supabase
      .from("profiles")
      .update({ name: String(f.get("name")), avatar_url: String(f.get("avatar_url")) })
      .eq("id", user.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      await qc.invalidateQueries({ queryKey: ["warehouse"] });
      toast.success("Perfil salvo");
      window.dispatchEvent(new Event("alumili-profile-updated"));
    }
  }
  async function password(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const form = e.currentTarget;
    const f = new FormData(form);
    const { error } = await supabase.auth.updateUser({
      password: String(f.get("new_password")),
      current_password: String(f.get("current_password")),
    });
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      form.reset();
      toast.success("Senha atualizada");
    }
  }
  return (
    <div className="settings-grid">
      <section className="section-box">
        <div className="section-head">
          <h2>Perfil do gestor</h2>
        </div>
        <form className="settings-form" onSubmit={profile}>
          <div className="field">
            <label htmlFor="profile-name">Nome</label>
            <input id="profile-name" name="name" defaultValue={d.profile?.name ?? ""} required />
          </div>
          <div className="field">
            <label htmlFor="avatar-url">Foto (endereço HTTPS)</label>
            <input
              id="avatar-url"
              name="avatar_url"
              type="url"
              pattern="https://.*"
              defaultValue={d.profile?.avatar_url ?? ""}
              placeholder="https://"
            />
          </div>
          <Button disabled={busy} className="self-start">
            <Save />
            Salvar perfil
          </Button>
        </form>
      </section>
      <section className="section-box">
        <div className="section-head">
          <h2>Segurança da conta</h2>
        </div>
        <form className="settings-form" onSubmit={password}>
          <div className="field">
            <label htmlFor="current-password">Senha atual</label>
            <input
              id="current-password"
              name="current_password"
              type="password"
              required
              autoComplete="current-password"
            />
          </div>
          <div className="field">
            <label htmlFor="new-password">Nova senha</label>
            <input
              id="new-password"
              name="new_password"
              type="password"
              minLength={8}
              required
              autoComplete="new-password"
            />
          </div>
          <Button variant="outline" disabled={busy} className="self-start">
            Alterar senha
          </Button>
        </form>
      </section>
      {[
        { title: "Categorias", items: d.categories, kind: "categoria" as const },
        { title: "Unidades de medida", items: d.units, kind: "unidade" as const },
        { title: "Fornecedores", items: d.suppliers, kind: "fornecedor" as const },
      ].map((s) => (
        <section className="section-box" key={s.kind}>
          <div className="section-head">
            <h2>{s.title}</h2>
            <Button size="sm" variant="outline" onClick={() => open({ kind: s.kind })}>
              <Plus />
              Adicionar
            </Button>
          </div>
          {s.items.length ? (
            <div className="px-6 pb-5 space-y-3">
              {s.items.map((x) => (
                <div key={x.id} className="border-t border-border pt-3 text-xs">
                  {x.name}
                  {"contact" in x && (
                    <small className="block text-muted-foreground mt-1">{x.contact}</small>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <Empty title="Nenhum cadastro" />
          )}
        </section>
      ))}
    </div>
  );
}
