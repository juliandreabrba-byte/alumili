import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, LockKeyhole, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Brand, WarehouseArt } from "./brand";
export function AuthPage({ denied = false }: { denied?: boolean }) {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(denied ? "Este acesso não está autorizado como gestor." : "");
  const [forgot, setForgot] = useState(false);
  const [sent, setSent] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    try {
      if (forgot) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSent(true);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password: String(f.get("password")),
        });
        if (error) throw new Error("E-mail ou senha incorretos. Verifique seus dados.");
        const { data, error: roleError } = await supabase.rpc("is_manager");
        if (roleError || !data) {
          await supabase.auth.signOut();
          throw new Error("Acesso restrito ao gestor autorizado.");
        }
        await navigate({ to: "/inicio" });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível entrar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <aside className="auth-visual">
        <Brand />
        <div>
          <h1>
            Seu almoxarifado.
            <br />
            Tudo sob controle.
          </h1>
          <p>Materiais organizados, estoque em dia e uma rotina mais tranquila.</p>
          <WarehouseArt />
        </div>
        <small>ALUMILI · Gestão de almoxarifado</small>
      </aside>
      <main className="auth-form-area">
        <div className="auth-form">
          <div className="metric-icon tone-info mb-6">
            <LockKeyhole />
          </div>
          <h2>{forgot ? "Recuperar acesso" : "Bem-vindo de volta"}</h2>
          <p>
            {forgot
              ? "Informe seu e-mail para receber o link de recuperação."
              : "Acesse sua conta para acompanhar o almoxarifado."}
          </p>
          {sent ? (
            <div className="form-note">
              Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.
            </div>
          ) : (
            <form onSubmit={submit}>
              <div className="field">
                <label htmlFor="email">E-mail</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Seu e-mail de acesso"
                  required
                />
              </div>
              {!forgot && (
                <div className="field">
                  <label htmlFor="password">Senha</label>
                  <div className="password-wrap">
                    <input
                      id="password"
                      name="password"
                      type={visible ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Digite sua senha"
                      required
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setVisible(!visible)}
                      aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                    >
                      {visible ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                  <Button
                    className="self-end text-xs"
                    type="button"
                    variant="link"
                    onClick={() => setForgot(true)}
                  >
                    Esqueci minha senha
                  </Button>
                </div>
              )}
              {error && (
                <p role="alert" className="error-message">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" disabled={busy}>
                {busy ? "Aguarde…" : forgot ? "Enviar link" : "Entrar no almoxarifado"}
                <ArrowRight />
              </Button>
            </form>
          )}
          {forgot && (
            <Button
              variant="link"
              className="mt-4"
              onClick={() => {
                setForgot(false);
                setSent(false);
              }}
            >
              Voltar para o login
            </Button>
          )}
          <div className="auth-badge">
            <ShieldCheck size={15} />
            Acesso exclusivo do gestor do almoxarifado
          </div>
        </div>
      </main>
    </div>
  );
}
export function ResetPassword() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [valid, setValid] = useState(false);
  const [checked, setChecked] = useState(false); // The recovery marker is read after hydration.
  return (
    <RecoveryForm
      busy={busy}
      setBusy={setBusy}
      error={error}
      setError={setError}
      done={done}
      setDone={setDone}
      valid={valid}
      setValid={setValid}
      checked={checked}
      setChecked={setChecked}
    />
  );
}
import { useEffect } from "react";
function RecoveryForm(p: {
  busy: boolean;
  setBusy: (v: boolean) => void;
  error: string;
  setError: (v: string) => void;
  done: boolean;
  setDone: (v: boolean) => void;
  valid: boolean;
  setValid: (v: boolean) => void;
  checked: boolean;
  setChecked: (v: boolean) => void;
}) {
  const navigate = useNavigate();
  useEffect(() => {
    p.setValid(new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery");
    p.setChecked(true);
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    p.setBusy(true);
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password !== f.get("confirm")) {
      p.setError("As senhas não coincidem.");
      p.setBusy(false);
      return;
    }
    const { error } = await supabase.auth.updateUser({ password });
    p.setBusy(false);
    if (error) p.setError(error.message);
    else p.setDone(true);
  }
  return (
    <div className="auth-page">
      <aside className="auth-visual">
        <Brand />
        <div>
          <h1>
            ALUMILI
            <br />
            Almoxarifado
          </h1>
          <WarehouseArt />
        </div>
      </aside>
      <main className="auth-form-area">
        <div className="auth-form">
          <h2>Redefinir senha</h2>
          {!p.checked ? (
            <p>Validando link…</p>
          ) : !p.valid ? (
            <p className="error-message">Link inválido. Solicite um novo link de recuperação.</p>
          ) : p.done ? (
            <p className="form-note">Senha atualizada com sucesso.</p>
          ) : (
            <form onSubmit={submit}>
              <div className="field">
                <label>
                  Nova senha
                  <input
                    name="password"
                    type="password"
                    minLength={8}
                    required
                    autoComplete="new-password"
                  />
                </label>
              </div>
              <div className="field">
                <label>
                  Confirmar senha
                  <input
                    name="confirm"
                    type="password"
                    minLength={8}
                    required
                    autoComplete="new-password"
                  />
                </label>
              </div>
              {p.error && (
                <p role="alert" className="error-message">
                  {p.error}
                </p>
              )}
              <Button disabled={p.busy}>Salvar nova senha</Button>
            </form>
          )}
          <Button variant="link" onClick={() => navigate({ to: "/auth" })}>
            Voltar ao login
          </Button>
        </div>
      </main>
    </div>
  );
}
