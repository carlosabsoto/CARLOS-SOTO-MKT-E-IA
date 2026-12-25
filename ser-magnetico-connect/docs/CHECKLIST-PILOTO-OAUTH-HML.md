# Ser Magnético Connect — diagnóstico de prontidão OAuth (HML)

## Checkpoint validado em 25/12/2026
Deployment `e2d9bac80beed7f4c8cad713c4423fac3b7853f3` responde:
- `GET /api/health` → 200, serviço funcionando, `readyForChatGPT=false`.
- `GET /.well-known/oauth-protected-resource/mcp-oauth` → 200, recurso `https://ser-magnetico-connect-hml.vercel.app/mcp-oauth` e authorization server Supabase.
- `GET /mcp-oauth` sem token → 401 `oauth_required`, com `WWW-Authenticate`.
- `GET /api/admin-eduzz` → 503 `admin_not_enabled`, proposital.

Os resultados foram observados no preview Vercel autenticado por ferramenta; **não** demonstram acesso direto de uma aluna via ChatGPT ou permissão pública do alias.

## Nova implementação
- `services/readiness.js`: diagnóstico que inspeciona presença/formato das variáveis, sem revelar qualquer valor secreto ou claim pessoal.
- `api/health.js`: retorno com checks declarativos e `readyForChatGPT=false` até prova de autenticação e autorização ponta a ponta.
- Mesmo com todos os flags ligados, o teste real continua necessário.

## Atenção ao piloto
- O modo de matrícula `eduzz_fixture` aceita apenas endereços fictícios `@example.invalid`. Eles não recebem mensagens de verificação. Portanto, **não é possível usar esse modo como comprovação de login real**.
- Não mudar o modo para aceitar um e-mail real sem separar os dados da matrícula piloto, definir a política de uso e implantar aprovação administrativa na homologação.
- Falta registrar o novo cliente público OAuth do Connect com o callback exato do plugin, aprová-lo para a audiência isolada sem afetar os quatro MCPs existentes, e testar a audiência do JWT na API PostgREST.
- A proteção Vercel do preview necessita de validação separada para que o ChatGPT consiga abrir o endpoint.

## Critério de liberação
**PASS** somente quando uma conta piloto real, com e-mail confirmado, receber um token OAuth do Connect e conseguir DAM com matrícula ativa, enquanto DAM cancelado / Bio sem matrícula / outra conta retornam 403. Sem esse conjunto de evidências, não ativar uso por alunas.

**Princípio SynergIA:** a administradora importa; o Connect decide; a aluna utiliza.
