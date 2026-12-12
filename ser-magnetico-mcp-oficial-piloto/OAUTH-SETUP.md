# Ponte OAuth do Ser Bio Humano — estado e instalação

**Status: código de Resource Server em homologação, OAuth NÃO ativado.**
Não distribua às alunas antes do fim da homologação.

## O que foi implementado
- `GET /.well-known/oauth-protected-resource/mcp-oauth` e `GET /.well-known/oauth-protected-resource`: descoberta pública de recurso com issuer/JWKS configurados, mesmo antes de existir client allowlist. Nenhum acesso a tools é concedido por essa rota.
- `POST /mcp-oauth`: MCP oficial com JWT OAuth verificado via JWKS remota (ES256 ou RS256), `iss` exato, `aud` exato, expiração válida, aud=https://ser-magnetico-mcp-oficial-piloto.vercel.app/mcp-oauth, sub autorizado explicitamente e client_id OAuth aprovado.
- `WWW-Authenticate` com `resource_metadata` quando não autenticado.
- Resposta 503 quando o provedor ou allowlist não estiverem configurados; resposta 401 para credencial ausente/inválida, 403 para usuário não autorizado.
- `/mcp` legado permanece autenticado pelo Bearer original. `ser-magnetico-mcp-demo` não é modificado.

## Antes de fazer deploy (na pasta ser-magnetico-mcp-oficial-piloto)
```powershell
git pull
npm install
npm audit
npm test
```
Esperar todos os testes aprovados e 0 vulnerabilidades; não publicar se falhar. A nova rota responde 503 sem configuração OAuth.

## Provedor OAuth (recomendado: Supabase Auth OAuth 2.1 isolado)
Documentação:
- https://supabase.com/docs/guides/auth/oauth-server
- https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication
- https://developers.openai.com/plugins/build/auth

1. Usar um projeto Supabase dedicado ao Ser Magnético, sem reaproveitar instâncias de clientes, SynergIA Fabril ou Agro.
2. Habilitar **OAuth 2.1 Server** em Authentication > OAuth Server.
3. Implementar interface web própria de login/consentimento (Authorization Path). Não basta habilitar a opção: Supabase exige UI que faça `getAuthorizationDetails`, `approveAuthorization` ou `denyAuthorization`.
4. Habilitar **Dynamic Client Registration** ou registrar um client OAuth de teste com redirect URI exata fornecida pelo ChatGPT.
5. Configurar JWTs assinados assimetricamente + JWKS. O Supabase emite OAuth access tokens com `aud=authenticated` por padrão, que NÃO atende à exigência de audiência vinculada ao MCP do ChatGPT. Configurar e testar um Custom Access Token Hook que, para o `client_id` OAuth aprovado, emita `aud=https://ser-magnetico-mcp-oficial-piloto.vercel.app/mcp-oauth`. A ponte exige esse `aud` exato E o `client_id` aprovado. Para logins normais manter `aud=authenticated`. Não publicar até validar a emissão e a verificação. Conferir issuer e claims reais no teste, sem copiar tokens em logs.
6. Confirmar descoberta do servidor de autorização: `https://<project-ref>.supabase.co/.well-known/oauth-authorization-server/auth/v1`. A resposta deve anunciar S256, endpoint token, endpoint authorization, e modo DCR ou client predefinido; conferir issuer exato.
7. Criar usuários somente de teste e uma **allowlist por ID do usuário**. O e-mail da aluna não deve ser usado como Client ID OAuth.

## Variáveis para cadastrar somente no projeto ser-magnetico-mcp-oficial-piloto (Vercel)
- `SER_MAGNETICO_OAUTH_ISSUER` — valor exato do campo `issuer` anunciado pelo servidor OAuth (ex. `https://<project-ref>.supabase.co/auth/v1`, confirmado via discovery).
- `SER_MAGNETICO_OAUTH_JWKS_URL` — URL HTTPS do JWKS oficial desse provedor (confirmada via discovery).
- `SER_MAGNETICO_OAUTH_ALLOWED_SUBS` — IDs `sub` dos usuários de teste autorizados, separados por vírgula. Não inserir e-mails ou tokens. Para produto, substituir por autorização baseada em banco/perfis ativos e habilitação por curso.\n- `SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS` — IDs dos clients OAuth do ChatGPT homologados no Supabase, separados por vírgula. Obrigatória; não inserir e-mails, tokens nem client secrets.
- As variáveis pré-existentes `SER_MAGNETICO_API_URL` e `SER_MAGNETICO_MCP_TOKEN` permanecem sem alteração.

**Nota:** O código só verifica o token JWT emitido pelo provedor. Ele não implementa um Authorization Server, tela de login, emissão de JWT, DCR ou concessão de consentimento. Esses componentes pertencem ao provedor e interface web a configurar.

## Testes antes do ChatGPT
1. `GET /.well-known/oauth-protected-resource/mcp-oauth` sem issuer/JWKS → HTTP 503.
2. Com as variáveis configuradas → HTTP 200 e `authorization_servers` apontando para o issuer real.
3. `POST /mcp-oauth` sem Bearer → HTTP 401 com header `WWW-Authenticate`.
4. JWT válido com usuário fora da allowlist → HTTP 403.
5. JWT válido com aud=https://ser-magnetico-mcp-oficial-piloto.vercel.app/mcp-oauth, usuário autorizado e client_id explicitamente aprovado → MCP initialize, tools/list, tools/call. Token padrão `aud=authenticated` deve ser recusado. JWT sem client_id ou de cliente diferente deve retornar 403.
6. Rastreamento oficial de teste: emocionais [14,15,16,28], sistema [3], pares de sistema [{sistema:3,par:2},{sistema:3,par:4}].
7. Somente depois adicionar novo Plugin ChatGPT em modo OAuth e escolher DCR ou client predefinido conforme discovery.

Não publicar em diretório público o manual Bio Humano ou dados de pacientes. Conteúdo técnico de biomagnetismo deve ser identificado como pertencente ao material do curso, não como diagnóstico médico.
