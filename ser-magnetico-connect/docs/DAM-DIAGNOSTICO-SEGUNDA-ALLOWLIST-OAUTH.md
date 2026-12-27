# DAM — Diagnóstico da segunda allowlist OAuth (26/12/2026)

## Achado técnico
A autenticação no Supabase às 18h55:43 BRT retornou HTTP 200 após a migração que acrescentou client OAuth `b0de127c-f855-4816-94e0-99cb961aa465` à audiência DAM no hook compartilhado, mas o ChatGPT ainda apresentou falha ao confirmar a conexão.

Ao inspecionar o **source do deployment de produção DAM** via Vercel (`dpl_GkYSF86ugEwHF7mqJTVw8E4UzxFp`), o arquivo `src/services/oauthGate.js` exige `SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS` em `configuracaoOAuth()`, independentemente da allowlist do Supabase. O projeto Vercel DAM tem essa variável configurada com `type=sensitive`, `target=production`, ID `5rYjaYhZLLk7OLgu`.

### Evidência temporal
- `SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS` foi atualizada em 2026-12-22T23:13:59.455Z.
- Deployment DAM foi criado em 2026-12-23T00:06:45.094Z.
- Novo cliente OAuth ChatGPT `b0de127c-f855-4816-94e0-99cb961aa465` foi registrado em **2026-12-23 22:21:27 UTC**, portanto **depois** da última edição da variável e do último deployment.

**Hipótese de maior confiança:** o novo client ID não consta na segunda lista de autorização do gateway DAM. Não foi possível confirmar o conteúdo da variável: o conector Vercel retorna metadados, mas não expõe o valor de variáveis sensíveis, inclusive com solicitação de descriptografia.

## Correção mínima no painel Vercel
1. Em Vercel > projeto `ser-magnetico-mcp-dam-piloto` > Settings > Environment Variables, abrir `SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS` de Production.
2. Preservar **todos os IDs existentes** e adicionar `,b0de127c-f855-4816-94e0-99cb961aa465` (se já estiver incluído, não duplicar).
3. Salvar e executar redeploy do ambiente **Production**, sem alterar outras variáveis. Não editar os quatro pilotos nem o hook Supabase novamente.
4. Retestar Conectar. Se persistir, obter logs de HTTP POST `initialize` e `tools/list` para MCP; verificar adicionalmente `SER_MAGNETICO_OAUTH_ALLOWED_SUBS` para a conta de teste, sem copiar seus dados para o chat.

## Segurança
Não sobrescrever a lista sensível inteira com IDs presumidos. O conector atual permite editar a variável, porém não consegue mostrar seu conteúdo para preservar os outros clientes. A única alteração persistida até aqui é a audiência DAM previamente autorizada no hook Supabase, com teste de isolamento dos demais pilotos. Para desfazê-la, existe o script `sql/013_dam_client_auth_audience_ROLLBACK.sql`.

## Limite da verificação
Não foi possível chamar o POST MCP diretamente pela ferramenta Vercel (apenas HTTP GET) e o container não tinha resolução de DNS externa. O SDK e registro da ferramenta foram identificados no source, mas não há comprovação de `initialize/tools/list` com token real.
