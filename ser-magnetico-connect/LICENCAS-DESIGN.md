# Licenciamento por aluna e curso — Ser Magnético Connect

## Situação atual auditada
- `auth.users`: identidade, login e credenciais gerenciadas por Supabase Auth. Não copiar senha, hash ou tokens para tabelas do aplicativo.
- `public.sm_recadastros`: nome, email, WhatsApp, turma, status do cadastro. Uma mesma aluna pode ter diferentes turmas; a RPC atual exige ao menos um cadastro `ativa`.
- `public.sm_permissoes_ia`: chave composta (usuario_id,produto); aceita apenas `bio-humano`, `dam-rapido`, `ia-3`, `ia-4`, sem vigência.
- `public.sm_tenho_acesso(text)`: considera status ativo, mas não início/vencimento.

## Modelo de licenciamento v2
`sm_licencas_ia` cria **uma linha por produto e concessão** (uma compra/renovação pode criar novas linhas). Campos:
- `usuario_id` FK `auth.users.id`
- `produto`: bio-humano, dam-rapido, bio-pet, espiritos-miasmas.
- `status`: ativa, suspensa, revogada.
- `inicio_em`, `expira_em`: TIMESTAMPTZ UTC, intervalo semiaberto [início, expiração).
- `origem`, `pedido_externo`: rastreabilidade de pagamento/compra; combinação origem/pedido/produto única quando há pedido.
- `combo_ref`: agrupamento comercial opcional; **combo com 4 cursos gera 4 linhas**, sem licença implícita.
- `alterado_por`, timestamps: auditoria inicial; antes de produção será preciso política de atualização de alterado_em e histórico imutável de eventos.

Exemplo: aluna Ana adquire DAM e Espíritos: duas linhas com vigências independentes. Aluna Bia compra combo: quatro linhas com a mesma `combo_ref`, podendo ter vencimentos diferentes. Renovação: nova linha com novo período e pedido; a RPC libera se **alguma** licença ativa estiver no período vigente.

## RPC proposta
A `sm_tenho_acesso_v2(produto)` exige sessão Supabase autenticada, cadastro ativo e ao menos uma licença vigente e ativa para aquele produto. Acesso expira automaticamente, sem cron; toda consulta nova deve verificar. `sm_tenho_acesso` atual permanece inalterada até a migração.

## Operação
- Atribuir compras por back-office autorizado, serviço verificado ou integração confiável de pagamentos. Nunca permitir que usuária autoatribua matrícula/curso.
- Não guardar senha na tabela. As políticas de senha, reset, MFA, troca de email pertencem ao Auth.
- As tabelas permitem alunas visualizar somente as próprias licenças. Nenhum INSERT/UPDATE/DELETE autorizado para usuárias.
- O fluxo OAuth dinâmico ainda requer solução confiável de **cliente→recurso**; não liberar produção apenas porque matrícula passou.
- Não converter `ia-3` e `ia-4` na tabela legada sem mapeamento e teste de migração; o modelo v2 usa slugs explícitos.
- O código é um **rascunho de migração**; nenhuma DDL executada.

## A validar antes de produção
1. Regra comercial de validade (ex. 6/12 meses a partir da compra, pagamento ou primeiro login).
2. Se uma compra combo poderá ter durações diferentes por curso.
3. Como chega a confirmação da compra; como estornos/cancelamentos suspendem acesso.
4. Quem aprova `sm_recadastros.status='ativa'` e se uma matrícula paga deve ativar automaticamente.
5. Segurança OAuth: nenhuma instalação consegue reutilizar audiência/consentimento de outro MCP.
6. Transição dos clientes de homologação; novo fluxo deve ter rollback.
