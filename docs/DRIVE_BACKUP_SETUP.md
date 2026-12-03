# Backup externo do ALUMILI para Google Drive

## O que esta rotina faz

- Executa diariamente às 09:15 UTC (06:15 no horário de Brasília), além de permitir execução manual.
- Lê as tabelas operacionais do schema `public` pela API REST do Supabase.
- Cria de forma idempotente a pasta `ALUMILI — BACKUPS` e as subpastas `Backup completo`, `Materiais`, `Movimentações`, `Reposições`, `Agenda`, `Cadastros` e `Schema e restauração`.
- Envia um JSON completo e cópias por categoria. Os arquivos são datados; esta primeira versão não apaga backups antigos.

## Secrets necessários no GitHub

No repositório, abra **Settings → Secrets and variables → Actions → New repository secret** e cadastre:

| Nome | Conteúdo |
| --- | --- |
| `SUPABASE_URL` | URL do projeto Supabase/Lovable Cloud |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave de serviço do Supabase. Nunca usar no frontend |
| `GOOGLE_CLIENT_ID` | OAuth Client ID de um projeto Google Cloud |
| `GOOGLE_CLIENT_SECRET` | OAuth Client Secret correspondente |
| `GOOGLE_REFRESH_TOKEN` | Refresh token OAuth com escopo `https://www.googleapis.com/auth/drive` |
| `GOOGLE_DRIVE_PARENT_FOLDER_ID` | Opcional: ID da pasta-pai onde a pasta ALUMILI será criada |

A conexão OAuth do Google Drive exibida dentro do Lovable não disponibiliza automaticamente seu token ao GitHub Actions. O token OAuth usado nesta rotina precisa ser criado separadamente e guardado somente nos GitHub Secrets. Uma API key simples do Google Drive não substitui OAuth e não permite gravar em um Drive privado.

## Escopo e limites importantes

Esta rotina exporta as tabelas operacionais: `materials`, `movements`, `replenishments`, `events`, `categories`, `units`, `suppliers`, `entries`, `exits` e `adjustments`.

Ela não exporta usuários de autenticação, senhas, tokens, sessões, chaves, nem as tabelas internas do Supabase. O Storage está vazio no momento da auditoria. O schema e as migrations continuam versionados no GitHub.

O JSON é uma cópia externa dos dados operacionais, não um dump físico integral do banco nem um backup point-in-time transacional. Mantenha também os backups nativos do Lovable Cloud. Antes de considerar a rotina pronta, execute manualmente, confirme os arquivos no Drive e teste a recuperação em um projeto separado. Não teste restauração diretamente na produção.

## Execução

Em **Actions → Backup diário do ALUMILI para Google Drive → Run workflow**. O job só funcionará depois que todos os Secrets obrigatórios forem configurados. O resultado e eventuais erros ficam no log da execução; nunca publique valores dos Secrets nos logs.
