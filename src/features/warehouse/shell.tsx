import { useEffect, useState } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Home,
  Package,
  ArrowDownToLine,
  ArrowUpFromLine,
  ClipboardCheck,
  ShoppingCart,
  CalendarDays,
  History,
  ChartNoAxesCombined,
  Settings,
  ChevronRight,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Brand } from "./brand";
export const navigation = [
  { to: "/inicio", label: "Início", icon: Home },
  { to: "/estoque", label: "Estoque", icon: Package },
  { to: "/entradas", label: "Entradas", icon: ArrowDownToLine },
  { to: "/saidas", label: "Saídas", icon: ArrowUpFromLine },
  { to: "/contagem", label: "Contagem de estoque", icon: ClipboardCheck },
  { to: "/reposicao", label: "Reposição", icon: ShoppingCart },
  { to: "/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/historico", label: "Histórico", icon: History },
  { to: "/relatorios", label: "Relatórios", icon: ChartNoAxesCombined },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
] as const;
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = navigation.find((n) => n.to === pathname);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Gestor");
  const [email, setEmail] = useState("");
  const [avatar, setAvatar] = useState("");
  const qc = useQueryClient();
  const navigate = useNavigate();
  useEffect(() => {
    if (!active) return;
    let disposed = false;
    const update = () => {
      void supabase.auth.getUser().then(async ({ data }) => {
        if (!data.user || disposed) return;
        setEmail(data.user.email ?? "");
        const { data: profile } = await supabase
          .from("profiles")
          .select("name,avatar_url")
          .eq("id", data.user.id)
          .maybeSingle();
        if (disposed) return;
        setName(profile?.name || "Gestor");
        setAvatar(profile?.avatar_url || "");
      });
    };
    update();
    window.addEventListener("alumili-profile-updated", update);
    return () => {
      disposed = true;
      window.removeEventListener("alumili-profile-updated", update);
    };
  }, [pathname, qc, active]);
  async function logout() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  if (!active) return children;
  return (
    <>
      <aside className={`app-sidebar ${open ? "open" : ""}`}>
        <Brand />
        <div className="nav-section">PRINCIPAL</div>
        <nav>
          {navigation.slice(0, 8).map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={`nav-item ${pathname === n.to ? "active" : ""}`}
              onClick={() => setOpen(false)}
            >
              <n.icon />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="nav-section">GERENCIAMENTO</div>
        <nav>
          {navigation.slice(8).map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={`nav-item ${pathname === n.to ? "active" : ""}`}
              onClick={() => setOpen(false)}
            >
              <n.icon />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="flex items-center gap-2 text-[11px] text-sidebar-muted">
            <ShieldCheck size={15} />
            Acesso exclusivo do gestor
          </div>
          <p className="text-[10px] text-sidebar-muted mt-2">ALUMILI · Almoxarifado</p>
        </div>
      </aside>
      {open && (
        <Button
          aria-label="Fechar menu"
          className="fixed inset-0 z-20 h-full w-full rounded-none bg-overlay"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="workspace">
        <header className="topbar">
          <div className="flex items-center gap-2">
            <Button
              className="mobile-menu"
              aria-label={open ? "Fechar menu" : "Abrir menu"}
              variant="ghost"
              size="icon"
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </Button>
            <div className="breadcrumb">
              <strong className="md:hidden text-primary">ALUMILI</strong>
              <span>Almoxarifado</span>
              <ChevronRight size={12} />
              <strong className="text-foreground font-medium">{active.label}</strong>
            </div>
          </div>
          <div className="account">
            <div className="account-text text-right">
              <div className="text-xs font-semibold">{name}</div>
              <div className="text-[10px] text-muted-foreground mt-1">Gestor do almoxarifado</div>
            </div>
            <Link to="/configuracoes" aria-label="Meu perfil">
              {avatar ? (
                <img className="avatar" src={avatar} alt={name} />
              ) : (
                <div className="avatar">{name.slice(0, 2).toUpperCase()}</div>
              )}
            </Link>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Sair da conta"
              title={`Sair: ${email}`}
              onClick={logout}
            >
              <LogOut className="text-muted-foreground" />
            </Button>
          </div>
        </header>
        {children}
      </div>
    </>
  );
}
