import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";

const clientId = process.env.GOOGLE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  console.error("Defina GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET no ambiente antes de executar.");
  process.exit(1);
}

const host = "127.0.0.1";
const port = 53682;
const redirectUri = `http://localhost:${port}/oauth2callback`;
const state = randomBytes(24).toString("hex");
const scope = "https://www.googleapis.com/auth/drive.file";
let finished = false;

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", redirectUri);
  if (url.pathname !== "/oauth2callback") {
    res.writeHead(404).end("Not found");
    return;
  }
  const returnedState = url.searchParams.get("state") ?? "";
  const validState = returnedState.length === state.length &&
    timingSafeEqual(Buffer.from(returnedState), Buffer.from(state));
  if (!validState) {
    res.writeHead(400).end("OAuth state inválido. Feche esta janela e tente novamente.");
    return;
  }
  if (url.searchParams.get("error")) {
    res.writeHead(400, { "content-type": "text/plain; charset=utf-8" })
      .end("Autorização recusada. Você pode fechar esta janela e tentar novamente.");
    console.error("Google OAuth recusado:", url.searchParams.get("error"));
    server.close();
    process.exitCode = 1;
    return;
  }
  const code = url.searchParams.get("code");
  if (!code) {
    res.writeHead(400).end("Código de autorização ausente.");
    return;
  }

  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });
    const tokens = await response.json();
    if (!response.ok || !tokens.refresh_token) {
      throw new Error(tokens.error_description ?? tokens.error ?? "Google não retornou refresh_token. Tente novamente com prompt de consentimento.");
    }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" })
      .end("<h2>Autorização concluída.</h2><p>Volte ao terminal. Você pode fechar esta janela.</p>");
    console.log("\nOAuth concluído. Copie o valor abaixo diretamente para o Secret GOOGLE_REFRESH_TOKEN no GitHub.");
    console.log("GOOGLE_REFRESH_TOKEN=" + tokens.refresh_token);
    console.log("\nNão envie este token em mensagens, não o coloque no código e não o salve no repositório.");
    finished = true;
    server.close();
  } catch (error) {
    res.writeHead(500, { "content-type": "text/plain; charset=utf-8" })
      .end("Falha ao trocar o código. Verifique o terminal e tente novamente.");
    console.error("Falha no OAuth:", error.message);
    server.close();
    process.exitCode = 1;
  }
});

server.listen(port, host, () => {
  const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  auth.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  }).toString();
  console.log("1) Abra este endereço no navegador e autorize a conta Google que receberá os backups:");
  console.log(auth.toString());
  console.log("\n2) Aguardando retorno OAuth em " + redirectUri);
});
process.on("SIGINT", () => {
  if (!finished) console.log("\nConfiguração cancelada.");
  server.close();
});
