import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const required = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_REFRESH_TOKEN",
];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required secret: ${key}`);
}

const supabaseUrl = process.env.SUPABASE_URL.replace(/\/$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const pageSize = 1000;
const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
const projectRef = new URL(supabaseUrl).hostname.split(".")[0];

// Tables verified in drizzle/migrations/0000_alumili_warehouse.sql.
const tables = [
  "manager_invitation",
  "user_roles",
  "profiles",
  "categories",
  "units",
  "suppliers",
  "materials",
  "replenishments",
  "movements",
  "entries",
  "exits",
  "adjustments",
  "events",
];

const categories = {
  "Materiais": ["materials", "categories", "units", "suppliers"],
  "Movimentações": ["movements", "entries", "exits", "adjustments"],
  "Reposições": ["replenishments"],
  "Agenda": ["events"],
  "Cadastros": ["manager_invitation", "user_roles", "profiles", "categories", "units", "suppliers"],
};

async function readTable(table) {
  const rows = [];
  for (let offset = 0; ; offset += pageSize) {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/${table}?select=*`,
      {
        headers: {
          apikey: serviceKey,
          // New Supabase sb_secret_ keys are API keys, not JWT bearer tokens.
          ...(serviceKey.startsWith("sb_") ? {} : { Authorization: `Bearer ${serviceKey}` }),
          Range: `${offset}-${offset + pageSize - 1}`,
          "Range-Unit": "items",
        },
      },
    );
    if (!response.ok) {
      throw new Error(`Supabase export failed for ${table}: ${response.status} ${await response.text()}`);
    }
    const page = await response.json();
    rows.push(...page);
    if (page.length < pageSize) break;
  }
  return rows;
}

async function googleAccessToken() {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) {
    throw new Error(`Google OAuth refresh failed: ${data.error ?? response.status}`);
  }
  return data.access_token;
}

async function driveRequest(token, url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...(options.headers ?? {}) },
  });
  if (!response.ok) {
    throw new Error(`Google Drive API failed: ${response.status} ${await response.text()}`);
  }
  return response.status === 204 ? null : response.json();
}

async function findOrCreateFolder(token, name, parentId) {
  const escaped = name.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const parentQuery = parentId ? ` and '${parentId}' in parents` : "";
  const query = encodeURIComponent(
    `name = '${escaped}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false${parentQuery}`,
  );
  const found = await driveRequest(
    token,
    `https://www.googleapis.com/drive/v3/files?q=${query}&pageSize=100&fields=files(id,name)`,
  );
  if (found.files?.length) return found.files[0].id;

  const created = await driveRequest(token, "https://www.googleapis.com/drive/v3/files?fields=id,name", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name,
      mimeType: "application/vnd.google-apps.folder",
      ...(parentId ? { parents: [parentId] } : {}),
    }),
  });
  return created.id;
}

async function uploadJson(token, folderId, name, content) {
  const boundary = "alumili_backup_boundary";
  const metadata = JSON.stringify({ name, mimeType: "application/json", parents: [folderId] });
  const body = [
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`,
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${content}\r\n`,
    `--${boundary}--`,
  ].join("");
  return driveRequest(
    token,
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink",
    {
      method: "POST",
      headers: { "content-type": `multipart/related; boundary=${boundary}` },
      body,
    },
  );
}

const data = {};
for (const table of tables) {
  data[table] = await readTable(table);
  console.log(`Exported ${table}: ${data[table].length} rows`);
}

const backup = {
  application: "ALUMILI",
  format_version: 1,
  generated_at: new Date().toISOString(),
  supabase_project_ref: projectRef,
  note: "Operational application data only. Authentication users, passwords, sessions, API keys and secrets are intentionally excluded. This JSON export is not a point-in-time physical database dump.",
  tables: data,
};

const outputDir = join(process.cwd(), "backup-output");
await mkdir(outputDir, { recursive: true });
const fullJson = JSON.stringify(backup, null, 2);
await writeFile(join(outputDir, `alumili-backup-${timestamp}.json`), fullJson);

const token = await googleAccessToken();
const rootId = await findOrCreateFolder(
  token,
  "ALUMILI — BACKUPS",
  process.env.GOOGLE_DRIVE_PARENT_FOLDER_ID || undefined,
);
const folderIds = {};
for (const folderName of [
  "Backup completo",
  "Materiais",
  "Movimentações",
  "Reposições",
  "Agenda",
  "Cadastros",
  "Schema e restauração",
]) {
  folderIds[folderName] = await findOrCreateFolder(token, folderName, rootId);
}

const fullUpload = await uploadJson(
  token,
  folderIds["Backup completo"],
  `alumili-backup-${timestamp}.json`,
  fullJson,
);
console.log(`Uploaded full backup: ${fullUpload.name} (${fullUpload.id})`);

for (const [folderName, tableNames] of Object.entries(categories)) {
  const categoryData = Object.fromEntries(tableNames.map((name) => [name, data[name]]));
  const payload = JSON.stringify({
    application: "ALUMILI",
    generated_at: backup.generated_at,
    category: folderName,
    tables: categoryData,
  }, null, 2);
  const uploaded = await uploadJson(
    token,
    folderIds[folderName],
    `${folderName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${timestamp}.json`,
    payload,
  );
  console.log(`Uploaded ${folderName}: ${uploaded.id}`);
}

const restoreGuide = [
  "ALUMILI — BACKUP E RESTAURAÇÃO",
  "",
  "Os arquivos em Backup completo contêm os dados operacionais das tabelas públicas do almoxarifado.",
  "O export não contém usuários de autenticação, senhas, tokens, chaves ou sessões.",
  "As definições de schema e migrations permanecem versionadas no repositório GitHub, em drizzle/migrations/.",
  "",
  "Este arquivo JSON é uma cópia de dados para recuperação assistida; não é um dump físico restaurável com pg_restore.",
  "Antes de restaurar, faça um backup do estado atual e teste em um projeto Supabase separado.",
  "Respeite a ordem das chaves estrangeiras: cadastros básicos, materiais, reposições, movimentações e eventos.",
  "Não importe movimentações sem conferir os saldos dos materiais para evitar duplicidade ou divergência.",
].join("\n");
await uploadJson(token, folderIds["Schema e restauração"], `LEIA-ME-restauracao-${timestamp}.txt`, JSON.stringify(restoreGuide));

console.log("ALUMILI backup completed successfully.");
