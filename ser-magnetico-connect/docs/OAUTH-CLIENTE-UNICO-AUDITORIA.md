# Auditoria de clientes OAuth — 24/12/2026

## Evidências verificadas
- `auth.oauth_clients`: sete clientes ativos cadastrados, seis do tipo `dynamic/public/none` e um `manual/confidential/client_secret_post`.
- Os seis clientes em `app_private.mcp_oauth_clients` permanecem vinculados exclusivamente aos quatro endpoints oficiais.
- O sétimo cliente dinâmico **não está autorizado para o Connect** e não deve ser reaproveitado.
- O hook `app_private.mcp_access_token_hook` não foi alterado.
- O simulador privado `sm_connect_hml.simular_hook_audiencia` reproduz as seis audiências oficiais e só poderia liberar um cliente Connect se a conta fosse **manual, pública, método none, ativa e explicitamente aprovada**.
- Teste SQL com seis clientes existentes, cliente não autorizado e UUID desconhecido: **8/8 casos aprovados**.

## Pendente para ativação real
1. Registrar uma nova aplicação OAuth **public / none / authorization_code com PKCE**, usando as URLs de retorno efetivamente solicitadas pelo ChatGPT. Fazer pelo painel/API administrativa do Supabase Auth, não por INSERT direto em schema `auth`.
2. Anotar o novo client ID e rever o contrato de callback no plugin. Usar `client.mode=provided` se o manifesto do plugin exigir.
3. Adicionar o novo cliente ao registro aprovado de recurso e, só após revisão, aplicar uma alteração mínima no hook existente preservando os seis clientes atuais.
4. Definir `SER_MAGNETICO_HML_STATIC_CLIENT_ID` apenas no projeto Vercel Connect HML; não ligar `SER_MAGNETICO_HML_GATE_ENABLED` até existir RPC real de licença segura e teste OAuth completo.
5. Resolver proteção de implantação do projeto HML com decisão explícita; a Vercel ainda exige autenticação de deploy para conexões externas.
6. Validar login real + JWT correto + matrícula de teste + chamada DAM. Nada aqui representa sucesso do fluxo ponta a ponta.

Referências: https://developers.openai.com/plugins/build/auth e https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication.
