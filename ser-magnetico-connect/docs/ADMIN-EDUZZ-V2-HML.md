# Painel Eduzz HML v2 — Frontend + Backend

## Status (24/12/2026)
- Frontend `public/admin-eduzz.html` com login administrativo Supabase por e-mail e senha, prévia e confirmação, sem armazenar token em armazenamento persistente. **Não publicado na Vercel** devido ao limite diário de deployments.
- API `api/admin-eduzz.js` fornece configuração pública segura via GET e prévia/confirmacão via POST; exige JWT válido, e-mail confirmado e pertinência à lista privada de administradores. Não permite confirmação anônima.
- Serviço `services/adminImport.js`: usa o mesmo parser de CSV no backend, SHA-256 da versão canônica e RPC administrativa; rejeita todo e-mail que não seja `@example.invalid` e ID não fictício.
- Migrações `006` e `007` aplicadas **no esquema privado de homologação** `sm_connect_hml` do projeto Supabase compartilhado. Não mudaram auth hooks, licenças operacionais nem tabelas de alunos de produção.
- Tabelas v2 separadas das anteriores, com lotes imutáveis por hash, repetição idempotente e RLS.
- Confirmação SQL repetida testada em transação revertida; confirmação e reenvio executados corretamente e após rollback 0 admins / 0 lotes / 0 linhas.
- Testes CI da branch: 72/72 aprovados.

## Falha fechada por padrão
- `SER_MAGNETICO_HML_ADMIN_ENABLED` não deve ser ativada antes de existir conta administrativa real e autorização verificada na tabela privada.
- `sm_connect_hml.eduzz_admins_v2` contém zero administradores. Nenhum usuário conseguirá confirmar um lote atualmente.
- Para ativar **somente o painel HML**, configurar no projeto `ser-magnetico-connect-hml` as variáveis:
  - `SER_MAGNETICO_HML_ADMIN_ENABLED=true`
  - `SER_MAGNETICO_OAUTH_ISSUER=https://pvcznpxxjqczynrpkusl.supabase.co/auth/v1`
  - `SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY` (chave pública do projeto, nunca service-role/secret)
- Vincular a conta de homologação **após comprovação da identidade**: adicionar seu `auth.users.id` a `sm_connect_hml.eduzz_admins_v2` por processo administrativo autenticado. Não adicionar alunos como administradores.
- Confirmação real com dados pessoais está **bloqueada** intencionalmente. Quando o relatório verdadeiro chegar, criar migração/rotina própria e política de retenção, mapeamento de cursos e verificação de cancelamentos/reembolsos.

## Fluxo de teste
1. Autenticar com e-mail/senha de uma conta Supabase Auth verificada, com membership HML.
2. Selecionar fixture `fixtures/eduzz-alunas-ficticias.csv`.
3. API valida sessão e membership; analisa o arquivo e entrega hash + prévia.
4. A administradora confirma somente após ver o resumo.
5. API refaz a análise, compara hash e envia ao RPC protegido, que grava lote v2 e linhas sem liberar licenças.
6. Repetir confirmação: devolve `repetido=true`. Uma segunda importação com outro arquivo gera outro lote sem sobrescrever o primeiro.

## Limitações explícitas
- Sem teste ponta a ponta via navegador (deploy mais novo pendente).
- Sem registro do cliente OAuth único / vinculação de audiência no hook real.
- Sem concessão de licenças para alunas reais e sem API Eduzz automática.
- O backend MCP ainda requer a função operacional `sm_tenho_acesso_v2` e OAuth válido para rastreios.

## Segurança
- O navegador envia senha só à API Auth do Supabase sobre HTTPS; não envia ao Connect. O token é mantido somente em memória da página.
- O servidor valida JWT + sessão e e-mail confirmado. O banco valida `auth.uid()` na lista privada.
- Não usar login/entitlement baseado somente no e-mail que vier do arquivo.
- Não utilizar a página HTML como substituto de revisão de autorização de produção.
