# OAuth dinâmico — checkpoint de segurança (23/12/2026)

## Constatação verificada
Supabase OAuth Server oferece Dynamic Client Registration (DCR), porém **não vincula de forma confiável o parâmetro RFC 8707 `resource` ao JWT nem o expõe na interface documentada de autorização**. Ver issue https://github.com/supabase/auth/issues/2610 (aberta em 23/12/2026). Atribuir `aud` só com base em `client_id` NÃO estabelece qual MCP recebeu o consentimento. Mesmo usar redirect_uri do ChatGPT não prova o recurso autorizado.

## Proibido
- Remover allowlists e atribuir automaticamente a qualquer client_id um `aud` compartilhado, sem vínculo de recurso.
- Obter vínculo apenas de registro dinâmico, e-mail, redirect_uri, nome do cliente ou argumento de ferramenta.
- Usar `aud=authenticated` no MCP.
- Executar migrations SQL de produção sem teste isolado e aprovação.

## Proposta de implementação segura
**Alternativa A (preferida para manter 4 IAs independentes):** um broker OAuth 2.1 de domínio próprio que controla consentimento, vincula request `resource` ao código de autorização e ao refresh token, valida PKCE e emite tokens assinados com `aud` exato, ou usa o Supabase exclusivamente para login. Fazer threat model, testes e revisão de implementação; não improvisar endpoints de OAuth.

**Alternativa B:** um único resource server MCP Ser Magnético Connect com quatro ferramentas, todas sob uma audiência de recurso única e um OAuth específico, e permissionamento por ferramenta via `sm_tenho_acesso`. **Ainda exige impedir concessão de tokens a clientes externos não confiáveis** (consentimento/registro/grant específico) e analisar compatibilidade da autorização por recurso no Supabase; não basta compartilhar a audiência.

## Trabalho concluído nesta branch
- `services/entitlement.js`: consulta ao Supabase da própria matrícula, negação por padrão.
- `services/oauthBinding.js`: verificação isolada do vínculo cliente-recurso, sem cadastro automático inseguro.
- Testes de regressão dos dois serviços.
- Aplicação dos vínculos automáticos permanece **BLOQUEADA** até existir fonte de confiança para `client_id → resource`.

## Critérios de homologação
- Nova instalação DAM do ChatGPT com cliente ID desconhecido, com autenticação e autorização legítimas.
- Token DAM jamais funciona em PET e vice-versa.
- Cliente externo ou usuário sem matrícula não consegue receber acesso, mesmo após DCR.
- Rotação e revogação não reutilizam autorização de recurso A em recurso B.
- Matrícula suspensa bloqueia consulta nova; sessão e tokens não abrem acesso indevido.
- Quatro pilotos de produção permanecem inalterados.

## Fontes
- https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication
- https://github.com/supabase/auth/issues/2610
