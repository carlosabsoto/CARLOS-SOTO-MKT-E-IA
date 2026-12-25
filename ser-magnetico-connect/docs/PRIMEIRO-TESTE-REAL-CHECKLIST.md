# Primeiro teste real — checklist de ativação do Connect (25/12/2026)

## Concluído hoje
- Supabase: chave `sb_publishable_` ativa localizada.
- Vercel: `SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY` registrada como variável criptografada de **preview apenas**, restrita à branch `feat/ser-magnetico-connect-multiusuario`.
- Não cadastramos OAuth client diretamente em `auth.oauth_clients` por SQL, pois isso contornaria a API administrativa e a validação do Supabase.
- Nenhum gate de licença foi habilitado e nenhuma conta real foi criada; quatro plugins oficiais sem alterações.

## Ação necessária no painel (uma única vez)
1. Acesse https://supabase.com/dashboard/project/pvcznpxxjqczynrpkusl/auth/oauth-server
2. Cadastre um novo cliente OAuth **público, sem secret, PKCE** para **Ser Magnético Connect HML**. A URL de retorno precisa ser **copiada exatamente** do diálogo de OAuth no criador de plugins ChatGPT; não reutilize o callback de outros plugins.
3. Copie o novo client ID. Configure-o no projeto Vercel HML como `SER_MAGNETICO_HML_STATIC_CLIENT_ID`, apenas em preview; não exponha o valor em documentação ou código.
4. O hook de audiência ainda necessita revisão específica para habilitar o novo cliente **sem tocar nas quatro audiências existentes**.
5. O modo `eduzz_fixture` permite apenas e-mails `@example.invalid`, que não recebem confirmação real. Preparar uma matrícula e uma conta piloto controladas, com e-mail verificável, **antes** de ligar o gate de licença.

## Teste técnico imediato
Na revisão publicada, `GET /api/health` mostra um JSON com `checks` e `pendingConfiguration`. O estado `readyForChatGPT` permanece falso até testes de autenticação, licença e autorização concluídos.
O MCP sem Bearer responde 401, a descoberta OAuth responde 200 e o painel admin, sem permissão, retorna 503.

## Resultado esperado do piloto final
- Uma aluna autorizada acessa DAM; outra aluna não autorizada recebe 403.
- Cancelamento revoga acesso; Bio Humano sem matrícula também não é liberado.
- Nenhum ID de aluna pode ser informado diretamente como argumento para ganhar acesso.

Princípio: **a administradora importa; o Connect autoriza; a aluna utiliza**.
