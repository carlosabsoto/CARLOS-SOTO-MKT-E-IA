# Ser Magnético Connect — JWT real e staging (checkpoint)

## Implementado
- `jwtVerifier.js` usa jose `jwtVerify` + JWKS remoto, restringe issuer, audience exata para cada MCP, RS256/ES256, expiração, assinatura, role e identidade.
- `accessGate.js` permanece agnóstico ao mecanismo de autorização: exige JWT verificado, vínculo cliente/recurso confiável e matrícula vigente, nessa ordem.
- `sm_connect_hml` já contém alunas fictícias e licenças; sua RPC de teste usa IDs fictícios e não recebe token de usuário real.
- Projeto de produção e hooks permanecem intactos.

## Bloqueio de integração: vinculação DCR ao recurso
O Supabase registra novos clientes ChatGPT via DCR, mas a prova de vinculação `client_id → recurso` precisa ocorrer num processo de autorização confiável. Não cadastraremos client_id automaticamente apenas por DCR nem usaremos `aud=authenticated`. Antes do deploy staging é necessário definir um authorization server que preserve o recurso solicitado (OAuth resource indicators e consentimento). Sem isso, `obterVinculoConfiavel` não terá fonte segura.

## Próximos testes
1. `npm install`, `npm test` na pasta `ser-magnetico-connect`. Esperar 23 casos em testes unitários; 5 de JWT têm verificadores simulados, não provam comunicação com Supabase.
2. Preparar ambiente staging com emissão assinada de JWT e teste de senha/login real com usuário piloto.
3. Conectar vínculo confiável de cliente/recurso.
4. Verificar compatibilidade do OAuth JWT de audiência MCP com a RPC REST de autorização, negando em caso de erro.
5. Testar usuário de um só curso, combo, expirado, cancelado e consumidor sem matrícula, incluindo `403` e `503` distintos.
6. Só após a homologação considerar migração dos quatro MCPs em ondas.

## Regra da experiência
`Cara → Crachá → Conversa` é uma decisão de acesso; *não é* implementação de redirecionamento automático do ChatGPT, dependente do cliente. Em todos os pedidos à API, revalidar licença.
