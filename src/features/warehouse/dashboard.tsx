import { Link } from "@tanstack/react-router";
import {
  Package,
  Boxes,
  ArrowDownToLine,
  ArrowUpFromLine,
  TriangleAlert,
  CalendarDays,
  ArrowRight,
  CheckCheck,
  ClipboardCheck,
  History,
  ShoppingCart,
  PackageOpen,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LucideIcon } from "lucide-react";
import {
  formatNumber,
  dateLabel,
  todayLocal,
  stockStatus,
  type Warehouse,
  type Movement,
} from "./domain";
import type { FormRequest } from "./forms";
export function Empty({
  icon: Icon = PackageOpen,
  title,
  description,
  children,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <Icon />
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {children}
    </div>
  );
}
const statusLabels: Record<string, string> = {
  normal: "Normal",
  baixo: "Estoque baixo",
  critico: "Crítico",
  zerado: "Zerado",
  pendente: "Pendente",
  solicitada: "Solicitada",
  recebida: "Recebida",
  concluido: "Concluído",
  "em andamento": "Em andamento",
  entrada: "Entrada",
  saida: "Saída",
  ajuste: "Ajuste",
};
export function Status({ value }: { value: string }) {
  const tone = ["normal", "entrada", "recebida", "concluido"].includes(value)
    ? "success"
    : ["zerado", "critico", "saida"].includes(value)
      ? "danger"
      : ["baixo", "pendente"].includes(value)
        ? "warning"
        : "info";
  return <span className={`status tone-${tone}`}>{statusLabels[value] ?? value}</span>;
}
export function MovementTable({
  rows,
  data,
  compact = false,
}: {
  rows: Movement[];
  data: Warehouse;
  compact?: boolean;
}) {
  return rows.length ? (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>MATERIAL</th>
            <th>TIPO</th>
            <th>QUANTIDADE</th>
            {!compact && (
              <>
                <th>SALDO ANTERIOR</th>
                <th>SALDO ATUAL</th>
                <th>FORNECEDOR / DESTINO</th>
                <th>OBSERVAÇÕES</th>
              </>
            )}
            <th>DATA</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => {
            const m = data.materials.find((m) => m.id === x.material_id);
            return (
              <tr key={x.id}>
                <td>
                  <strong>{m?.name ?? "Material"}</strong>
                  <small>{m?.code}</small>
                </td>
                <td>
                  <Status value={x.kind} />
                </td>
                <td
                  className={
                    x.kind === "entrada" ? "text-success" : x.kind === "saida" ? "text-danger" : ""
                  }
                >
                  {x.kind === "entrada" ? "+" : x.kind === "saida" ? "-" : ""}
                  {formatNumber(x.quantity)} <span className="text-muted-foreground">{x.unit}</span>
                </td>
                {!compact && (
                  <>
                    <td>
                      {formatNumber(x.previous_balance)} {x.unit}
                    </td>
                    <td>
                      {formatNumber(x.new_balance)} {x.unit}
                    </td>
                    <td>
                      {x.party || "—"}
                      <small>{x.reference}</small>
                    </td>
                    <td>{x.notes || "—"}</td>
                  </>
                )}
                <td>
                  {dateLabel(x.occurred_at)}
                  <small>
                    {new Date(x.occurred_at).toLocaleTimeString("pt-BR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </small>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty
      icon={History}
      title="Nenhuma movimentação registrada"
      description="As entradas, saídas e contagens aparecerão aqui."
    />
  );
}
function Metric({
  icon: Icon,
  title,
  value,
  foot,
  tone = "info",
}: {
  icon: LucideIcon;
  title: string;
  value: number;
  foot: string;
  tone?: string;
}) {
  return (
    <article className="metric">
      <div className="metric-top">
        <span>{title}</span>
        <span className={`metric-icon tone-${tone}`}>
          <Icon />
        </span>
      </div>
      <div className="metric-value">{formatNumber(value)}</div>
      <div className="metric-foot">
        {tone === "success" ? <CheckCheck size={12} /> : null}
        {foot}
      </div>
    </article>
  );
}
export function Dashboard({ data: d, open }: { data: Warehouse; open: (r: FormRequest) => void }) {
  const active = d.materials.filter((x) => x.active);
  const low = active.filter((x) => x.quantity <= x.minimum);
  const events = d.events.filter((x) => x.date >= todayLocal() && x.status !== "concluido");
  const today = d.movements.filter(
    (x) => todayLocal() === new Date(x.occurred_at).toLocaleDateString("sv-SE"),
  );
  const pending = d.replenishments.filter((x) => x.status !== "recebida");
  return (
    <>
      <div className="metric-grid">
        <Metric
          title="Materiais cadastrados"
          value={active.length}
          foot="Materiais ativos no almoxarifado"
          icon={Package}
        />
        <Metric
          title="Materiais disponíveis"
          value={active.filter((x) => x.quantity > 0).length}
          foot="Com saldo disponível"
          tone="success"
          icon={Boxes}
        />
        <Metric
          title="Entradas hoje"
          value={today.filter((x) => x.kind === "entrada").length}
          foot="Recebimentos registrados no dia"
          tone="success"
          icon={ArrowDownToLine}
        />
        <Metric
          title="Saídas hoje"
          value={today.filter((x) => x.kind === "saida").length}
          foot="Retiradas registradas no dia"
          icon={ArrowUpFromLine}
        />
        <Metric
          title="Estoque baixo"
          value={low.filter((x) => x.quantity > 0).length}
          foot="Materiais no limite ou abaixo"
          tone="warning"
          icon={TriangleAlert}
        />
        <Metric
          title="Estoque zerado"
          value={active.filter((x) => x.quantity === 0).length}
          foot="Materiais sem saldo disponível"
          tone="danger"
          icon={PackageOpen}
        />
        <Metric
          title="Reposições pendentes"
          value={pending.length}
          foot="Aguardando compra ou recebimento"
          tone="warning"
          icon={ShoppingCart}
        />
        <Metric
          title="Próximos compromissos"
          value={events.length}
          foot="Compromissos da sua agenda"
          icon={CalendarDays}
        />
      </div>
      <div className="dashboard-columns">
        <div>
          <section className="section-box">
            <div className="section-head">
              <div>
                <h2>
                  <History />
                  Movimentações recentes
                </h2>
                <p>Últimos registros do almoxarifado</p>
              </div>
              <Link className="section-link" to="/historico">
                Ver histórico
                <ArrowRight />
              </Link>
            </div>
            <MovementTable rows={d.movements.slice(0, 6)} data={d} compact />
            {!d.movements.length && (
              <div className="flex justify-center pb-6">
                <Button size="sm" variant="outline" onClick={() => open({ kind: "entrada" })}>
                  <ArrowDownToLine />
                  Registrar primeira entrada
                </Button>
              </div>
            )}
          </section>
          <div className="quick-actions">
            <Button
              variant="outline"
              className="quick-action"
              onClick={() => open({ kind: "material" })}
            >
              <span className="metric-icon tone-info">
                <Package />
              </span>
              <div>
                <h3>Novo material</h3>
                <p>Adicionar ao estoque</p>
              </div>
              <ArrowRight />
            </Button>
            <Button
              variant="outline"
              className="quick-action"
              onClick={() => open({ kind: "ajuste" })}
            >
              <span className="metric-icon tone-success">
                <ClipboardCheck />
              </span>
              <div>
                <h3>Conferir estoque</h3>
                <p>Registrar contagem física</p>
              </div>
              <ArrowRight />
            </Button>
            <Button
              variant="outline"
              className="quick-action"
              onClick={() => open({ kind: "evento" })}
            >
              <span className="metric-icon tone-warning">
                <CalendarDays />
              </span>
              <div>
                <h3>Novo compromisso</h3>
                <p>Organizar sua rotina</p>
              </div>
              <ArrowRight />
            </Button>
          </div>
          <section className="mt-6 flex items-center gap-3 border-l-2 border-primary py-3 pl-4">
            <ShieldCheck className="size-5 text-primary" />
            <div>
              <h3 className="text-xs font-semibold">Organização que faz a diferença</h3>
              <p className="text-[11px] text-muted-foreground mt-1">
                Estoque conferido, materiais no lugar e trabalho em dia.
              </p>
            </div>
          </section>
        </div>
        <div className="dashboard-side">
          <section className="section-box">
            <div className="section-head">
              <h2>
                <TriangleAlert className="text-warning" />
                Alertas de estoque
              </h2>
              <span className="status tone-warning">{low.length} alertas</span>
            </div>
            <div className={`alert-summary ${low.length ? "warning" : ""}`}>
              <ShieldCheck />
              <div>
                <strong>
                  {low.length ? "Materiais precisam de atenção" : "Tudo certo por aqui"}
                </strong>
                <br />
                {low.length
                  ? "Confira os materiais e planeje a reposição."
                  : "Não há alertas de reposição no momento."}
              </div>
            </div>
            {low.slice(0, 4).map((m) => (
              <div key={m.id} className="alert-row">
                <div>
                  <h3>{m.name}</h3>
                  <p>
                    Disponível: {formatNumber(m.quantity)} {m.unit} · Mínimo:{" "}
                    {formatNumber(m.minimum)} {m.unit}
                  </p>
                </div>
                <Status value={stockStatus(m.quantity, m.minimum)} />
              </div>
            ))}
            <div className="px-6 py-4">
              <Link className="section-link" to="/reposicao">
                Ver reposições
                <ArrowRight />
              </Link>
            </div>
          </section>
          <section className="section-box mt-6">
            <div className="section-head">
              <div>
                <h2>
                  <CalendarDays />
                  Agenda
                </h2>
                <p>Seus próximos compromissos</p>
              </div>
              <Link className="section-link" to="/agenda">
                Ver agenda
                <ArrowRight />
              </Link>
            </div>
            {events.length ? (
              events.slice(0, 3).map((e) => (
                <div className="agenda-row" key={e.id}>
                  <div className="day-tile">
                    {e.date.slice(8)}
                    <span>
                      {new Date(e.date + "T12:00:00")
                        .toLocaleDateString("pt-BR", { month: "short" })
                        .replace(".", "")}
                    </span>
                  </div>
                  <div>
                    <h3>{e.title}</h3>
                    <p>
                      {e.time.slice(0, 5)} · {e.category}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <Empty
                icon={CalendarDays}
                title="Agenda livre"
                description="Nenhum compromisso previsto."
              />
            )}
          </section>
        </div>
      </div>
    </>
  );
}
