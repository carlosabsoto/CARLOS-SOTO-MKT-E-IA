# Permissões por matrícula — snapshot Eduzz fictício (HML)

## Comportamento validado
- A aluna é identificada pelo vínculo privado `sm_connect_hml.eduzz_identidades.auth_user_id`, **não** por UUID fornecido pelo plugin.
- O lote confirmado mais recente, determinado por `ordem_importacao`, define o conjunto **completo** de matrículas válidas neste momento. Esta política exige que cada arquivo exportado seja um snapshot completo, e não uma lista incremental.
- Se o produto estiver ativo e associado à aluna, a função simulada retorna `true`.
- Matrícula cancelada, produto ausente no snapshot, identidade desconhecida, duplicidade ambígua ou e-mail inconsistente no próprio snapshot retornam `false`.
- A função `sm_connect_hml.simular_permissao_snapshot_v2(uuid,text)` permanece PRIVADA, sem EXECUTE para `anon` ou `authenticated`.
- Teste SQL rollbackado verificou: DAM ativo aprovado, Bio Humano ativo aprovado, outra identidade negada, DAM cancelado negado, Bio Humano removido do snapshot negado. Dados persistidos na estrutura v2 após teste: zero.

## Observações antes de uma ativação real
- **Nunca usar esta função privada como RPC do ChatGPT**. O backend operacional deve validar OAuth criptograficamente, associar a sessão a `auth.uid()` e obter autorização de uma função que ignore UUID enviado pelo cliente.
- Confirmar o modelo real de exportação Eduzz: se CSV for incremental, adaptar o consolidado de compras/cancelamentos antes de conceder qualquer acesso.
- O vínculo fictício não comprova identidade de usuária real nem mudanças de e-mail. Incluir checagem de identidade comprovada no fluxo real.
- A política simplifica a operação: importar o snapshot completo, confirmar, e as autorizações futuras passam a refletir o status sem conceder licenças manualmente.
- Esta migração não altera hook OAuth, produção, client ID, Vercel nem quatro plugins oficiais. Login ponta a ponta ainda não realizado.

## Regressão
Aplicar `sql/tests/009_snapshot_permissoes_hml.test.sql` apenas em homologação. O teste abre `BEGIN` e termina em `ROLLBACK`.
