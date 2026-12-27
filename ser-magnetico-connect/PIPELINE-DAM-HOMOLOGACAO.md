# Checkpoint 7 — pipeline DAM integrado (sem deploy)

## Objetivo
Aplicar "Cara → Crachá → Conversa" no ponto certo da execução: o servidor não consulta o catálogo DAM antes de confirmar autenticação OAuth, vínculo do cliente ao recurso DAM e uma licença vigente.

## Componentes
- `services/stagingDamPipeline.js`: combina `decidirAcesso` e o núcleo de consulta do DAM, com negação por padrão.
- `tests/stagingDamPipeline.test.js`: seis casos simulados, incluindo o teste de **zero chamadas ao catálogo** quando usuário não tem licença, assinatura inválida, vínculo à outra IA ou banco indisponível.
- Os testes não contêm dados oficiais; o resultado de conteúdo é explicitamente simulado.
- O próprio `stagingDamPipeline` ainda não é uma rota MCP HTTP, nem contém DCR, PKCE, consentimento, emissão de token ou renovação de sessão. Não publicar nem apresentá-lo como fluxo real do ChatGPT.

## Próxima integração (necessária antes de qualquer deploy)
1. Definir um mecanismo de resource binding confiável, incluindo consentimento e token resource-bound. O DCR autônomo do Supabase **não** informa por si o recurso a conceder.
2. Implementar adapters reais `verificarJwt`, `obterVinculoConfiavel` e `consultarLicenca` sobre credenciais e permissões de homologação. Não usar dados fictícios de `sm_connect_hml` como direitos reais de usuário.
3. Conectar ao transporte MCP Streamable HTTP de teste; manter a rota DAM atual intacta.
4. Validar com conta de usuária piloto, DAM ativo, sem matrícula, matrícula expirada e cliente novo.
5. Auditar se o tipo de token emitido pelo OAuth Supabase pode ser usado diretamente na RPC com `auth.uid()`, sem liberar `aud=authenticated` na API MCP.
6. Somente após teste real, planejar substituição de endpoints de produção com rollback.

## Conclusão
Este checkpoint demonstra que o **conteúdo é bloqueado após a avaliação do crachá**, mas não prova conexão real via ChatGPT. Nenhum projeto de produção foi alterado.
