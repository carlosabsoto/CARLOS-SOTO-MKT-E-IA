# Cara → Crachá → Conversa — checkpoint

Implementado em `services/accessGate.js`: uma decisão de acesso por produto, verificada por chamada. O servidor responsável pelo MCP deverá usar o resultado para permitir a solicitação ou negar acesso.

## Contratos exigidos (ainda NÃO conectados à produção)
- `verificarJwt(token,recurso)`: valida assinatura contra JWKS, expiração, emissor, audiência exata e claims. O retorno sozinho não representa validação.
- `obterVinculoConfiavel(client_id,recurso)`: acessa somente registro criado por fluxo de autorização do recurso comprovado, não conteúdo fornecido por usuária ou registrado automaticamente via DCR sem vínculo.
- `consultarLicenca(token,produto,{rpc:'sm_tenho_acesso_v2'})`: usa a identidade da própria aluna; status + início + vencimento.
- Nunca executar o rastreio se `liberado=false`. Na conexão inicial, retorno de sucesso é mensagem de disponibilidade; abrir conversa automaticamente é assunto de UX da plataforma ChatGPT, não promessa do MCP.

## Resposta de sucesso
`{liberado:true,codigo:'ACESSO_LIBERADO',status:200,mensagem:'Conectada ao Ser Magnético — DAM. Pode enviar seu rastreio.'}`

## Respostas de falha
- `NAO_AUTENTICADO`: requer conexão
- `NAO_AUTORIZADO`: identidade/vínculo inválidos
- `SEM_LICENCA_VIGENTE`: curso não disponível/expirado/suspenso
- `VERIFICACAO_INDISPONIVEL`: falha no Supabase, negar sem informar licença inválida
- `PRODUTO_INVALIDO`: recurso desconhecido

## Sequência de rollout
1. Rodar `npm test` (inclui 8 cenários adicionais).
2. Revisar e testar isoladamente a RPC de licença v2 em staging.
3. Implementar binding do OAuth cliente-recurso confiável e verificador JWT real no servidor isolado.
4. Integrar resposta de acesso ao endpoint DAM de staging e testar com conta piloto.
5. Validar outras três IAs e migração gradual.

**NENHUMA ALTERAÇÃO** no hook Supabase, nos servidores Vercel dos quatro pilotos ou em seus recursos existentes.
