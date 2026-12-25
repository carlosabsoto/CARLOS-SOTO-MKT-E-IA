# Connect — uma aplicação OAuth para todas as alunas

## Decisão de arquitetura
Usar **cliente OAuth pré-registrado** no Supabase, com um único `client_id` configurado na integração ChatGPT/Ser Magnético Connect. O `client_id` identifica o aplicativo ChatGPT, **não** a aluna. Cada aluna autentica no mesmo provedor e obtém um token individual contendo `sub`. Cada consulta verifica a licença por `sub` e `produto`.

Referências:
- https://developers.openai.com/plugins/build/auth
- https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication

## Passos para homologar (ainda não concluídos)
1. Supabase Auth → OAuth Server: registrar UMA aplicação pública com PKCE/S256, usando **callback exato apresentado no painel do plugin do ChatGPT**, sem assumir a URI por conta própria.
2. ChatGPT: selecionar cliente OAuth pré-definido, informar o `client_id` e método de autenticação `none` quando suportado pelo cliente registrado. Confirmar qual callback (estável ou individual) a interface realmente exige.
3. Autorizar esse cliente para **somente** `https://ser-magnetico-connect-hml.vercel.app/mcp-oauth` no hook de acesso Supabase, sem mexer nas audiências dos quatro MCPs já operacionais. Exige revisão e migração explícita antes de alterar o hook atual.
4. Configurar variáveis somente no projeto Vercel `ser-magnetico-connect-hml`: `SER_MAGNETICO_HML_STATIC_CLIENT_ID` (UUID do cliente registrado), `SER_MAGNETICO_OAUTH_ISSUER`, `SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY`. Manter `SER_MAGNETICO_HML_GATE_ENABLED` desligada até a verificação de licença efetiva.
5. Implementar RPC real `sm_tenho_acesso_v2` com `auth.uid()` e matrículas confirmadas; no momento **não existe** em produção. O protótipo privado `sm_connect_hml` não deve ser exposto diretamente.
6. A camada de domínio já verifica JWT (assinatura, issuer, audiência, client_id, sub), existência/e-mail confirmado com Supabase Auth e consulta de licença. No código de hoje a autorização só passa quando todos os itens estão operacionais; caso contrário, falha fechada.
7. Os previews e o domínio de homologação estão com Vercel Authentication; o ChatGPT externo não conseguirá consumir a URL enquanto houver proteção de implantação. Resolver a proteção de forma específica ao MCP de homologação com aprovação explícita, mantendo autenticação OAuth no aplicativo. **Não desativar proteção silenciosamente.**
8. Fazer teste com uma conta piloto verdadeira e matrícula de teste, depois replicar a política por curso. Separar dados do cliente por organização para o rollout B2B.

## Por que é mais simples
O cliente é registrado uma vez por **aplicação**, não uma vez por aluna. Mesmo com centenas de alunas, a quantidade de clientes OAuth permanece um para o Connect; cada pessoa tem `sub`, sessão e permissões próprias. Não é obrigatório implementar DCR nem criar emissor JWT próprio para este MVP.

## Isolamento
Não reutilizar client_id do DAM/Bio Humano/PET/Espíritos em produção: suas audiências permanecem nos endpoints atuais. Não usar `aud=authenticated` como autorização do MCP nem confiar só no e-mail, na seleção de curso ou em headers/argumentos de ferramenta.

## Estado verificado
- Implementação estática em `services/connectClientPolicy.js` e `services/stagingAccess.js`.
- Falta registrar o cliente e configurar as variáveis; a regra de segurança exige ambos.
- O MCP não anuncia `readyForChatGPT: true` até a conclusão do teste real.
