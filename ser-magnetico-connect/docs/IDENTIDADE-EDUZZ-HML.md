# Vinculação de identidade às matrículas — homologação fictícia

## Fluxo verificado
1. CSV Eduzz fictício importado e confirmado na base privada.
2. O administrador de homologação vincula `aluno_externo_id` a um UUID **fictício**; o UUID do teste não existe em `auth.users`.
3. A função de simulação consulta acesso pela identidade e pelo produto.
4. Matrícula não confirmada, cancelada, sem mapeamento, não vinculada ou usuário desconhecido: acesso negado.

## Teste 24/12/2026
- Ana simulada `EDZ-1001` → DAM e Bio Humano aprovados, Bio PET negado.
- Beatriz simulada `EDZ-1002` → DAM negado (cancelada).
- Carla simulada `EDZ-1003` → Bio PET aprovado, Bio Humano negado.
- UUID desconhecido → DAM negado.
- **7/7 cenários SQL aprovados**.
- Tabela `eduzz_identidades` com RLS e sem leitura por `anon` e `authenticated`.
- Funções `vincular_identidade_ficticia` e `simular_direito_por_identidade` sem permissão de execução por usuários comuns.

## Para produção — ainda não implementado
- O vínculo com `auth.users.id` precisa exigir login OAuth previamente validado e prova segura de associação ao cadastro Eduzz; não aceitar um UUID/e-mail livre enviado pelo ChatGPT.
- A autorização em produção deve usar a identidade extraída do JWT verificado no backend, não um UUID recebido em argumento de ferramenta.
- A função simulada não é RPC pública, não libera qualquer ferramenta MCP e não interfere no hook OAuth dos quatro plugins atuais.
- Definir tratamento de e-mail divergente, alteração de titularidade, cancelamentos, múltiplas organizações e auditoria.
