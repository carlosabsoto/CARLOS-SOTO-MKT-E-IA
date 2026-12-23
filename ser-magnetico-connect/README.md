# Ser Magnético Connect — desenho multiusuário (NÃO PUBLICADO)

Objetivo: experiência Conectar > Login > usar as IAs que a matrícula autoriza, sem editar variáveis Vercel ou hooks por aluna.

## Auditoria de 2026-12-23
- **Hoje** o hook `app_private.mcp_access_token_hook` mapeia client IDs específicos para uma das quatro audiências MCP.
- **Hoje** os quatro servidores exigem allowlist estática de client IDs e, no modo default `static`, de `sub` de usuário.
- Já existe `public.sm_tenho_acesso(p_produto text)`: exige `sm_recadastros.status='ativa'` e `sm_permissoes_ia.status='ativa'` para produto exato e usuário autenticado.
- Nenhuma permissão ativa de produto foi observada na consulta inicial; validar matrícula piloto antes de habilitar database.
- **Não basta aceitar todo client_id dinâmico**: é obrigatório vincular o cliente OAuth de maneira verificável ao MCP correto antes de emitir `aud` e aceitar tokens.

## Arquitetura de rollout seguro
1. Centralizar no Supabase uma **vinculação confiável** `client_id -> resource_uri -> produto`, criada somente durante um fluxo de autorização por recurso autenticado e validado no servidor. Nunca inferir produto apenas do e-mail, domínio de redirect ou um campo arbitrário enviado pelo cliente.
2. Na emissão do token, o hook consulta essa vinculação autorizada e emite `aud` exato para o recurso solicitado. Registrar consentimento por cliente, usuário e recurso, evitando reutilização em outras IAs. Não admitir tokens `aud=authenticated` nos MCPs.
3. No MCP, manter JWT assinado, issuer exato, audiência exata, role e cliente vinculado. O tipo de produto é fixado no servidor, nunca fornecido pela pessoa que faz a chamada.
4. Após JWT, chamar `sm_tenho_acesso` com o Bearer da própria aluna e publishable key; negar por padrão; nunca service_role no MCP.
5. Definir e confirmar no cadastro os quatro slugs oficiais: DAM já conhecido como `dam-rapido`; os demais NÃO foram confirmados. Testar matrículas concedidas e revogadas.
6. Criar conta de aluna piloto (diferente do desenvolvedor) e validar: sem matrícula, com matrícula de só um curso, matrícula revogada, login expirado, nova instalação ChatGPT, isolamento entre quatro MCPs.
7. Implementar primeiro em novo endpoint/ambiente isolado; manter os quatro MCPs originais e OAuth atuais como fallback durante testes. Migrar um produto por vez, com rollback documentado.

## Andamento
- [x] Auditoria read-only do hook, MCP DAM e tabelas de permissões
- [x] Protótipo de consulta de matrícula reutilizável e testes unitários
- [ ] Binding OAuth dinâmico de cliente/recurso validado
- [ ] Definição dos quatro slugs e permissões de teste
- [ ] Testes de integração Supabase e contas reais
- [ ] Vercel staging e migração gradual
- [ ] Aprovação de alterações no banco/hook/produção

**NENHUMA ALTERAÇÃO feita em hook, tabelas, Vercel, projetos Bio Humano/DAM/PET/Espíritos em produção.**
