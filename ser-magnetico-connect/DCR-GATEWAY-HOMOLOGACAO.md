# DCR Gateway por IA — checkpoint de homologação

## Confirmado em 23/12/2026
- Supabase Auth suporta registro dinâmico OAuth 2.1 e JWT com custom access token hook.
- O recurso OAuth `resource` não é propagado de forma confiável ao token. [auth/issues/2610](https://github.com/supabase/auth/issues/2610) permanece aberto.
- O gateway deve fixar **a URI do recurso no servidor**, validar callbacks permitidos e persistir a associação antes de aprovar uma instalação.
- Não basta registrar automaticamente todo client_id no hook.

## Código criado
`services/clientRegistration.js`:
- verifica callback no hostname exato `chatgpt.com`, no caminho `/connector/oauth/<identificador>`;
- rejeita `resource`, `client_id`, `client_secret` enviados pelo solicitante;
- aceita apenas authorization_code e clientes públicos sem segredo no protótipo;
- executa adaptadores `criarCliente`, `gravarVinculo`, `cancelarCliente`;
- nega se o banco não confirmar a persistência do vínculo, e tenta revogar o cliente criado;
- não contém endpoint DCR real e NÃO implementa token exchange, consent, PKCE ou refresh.

## Supabase staging: objetos reais criados
Na schema privada `sm_connect_hml`:
- `oauth_vinculos`, restrição de um client_id único, URI de recurso na lista conhecida e status ativo/revogado.
- `vinculo_confere_teste(client_id,recurso)` apenas para uso interno/DB.
- sem GRANT para `anon` ou `authenticated`, sem exposição pública pelo Data API.
- os registros usados até agora são UUIDs **fictícios**.

### Testes SQL observados
1. client_id fictício para DAM, URI DAM correta: permitido.
2. mesmo cliente para Bio PET: negado.
3. cliente desconhecido: negado.
4. recurso externo: negado.
5. revogação: nega vínculo anteriormente válido.
Todos aprovados.

## Próximo desenvolvimento necessário
- Broker OAuth real (authorization server por recurso ou proxy com separação por recurso) com DCR, PKCE, consentimento e emissão de tokens resource-bound, auditados.
- Operação de vínculo com banco com credencial de back-end, nunca escrita diretamente pela aluna; prevenção de replay e concorrência.
- Registrar cliente somente após validação do caminho de registro servido pela IA esperada e proteger `registration_endpoint` contra abuso.
- Revogação e renovação de tokens mantendo resource binding.
- Testar com conta piloto autenticada e licenças v2; rejeitar token de outro MCP em todas as ferramentas.
- Aplicar somente em endpoint novo de homologação, sem tocar nos quatro plugins atuais.

## Não feito
**Nenhum DCR real, deploy no Vercel ou mudança de hook/token em produção.** Os testes de cadastro Node são simulados. Não afirmar que a conexão de uma conta nova no ChatGPT funciona antes da integração E2E.
