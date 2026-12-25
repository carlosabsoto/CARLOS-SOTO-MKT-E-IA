# Importação Eduzz → Ser Magnético Connect (MVP)

## Objetivo
Permitir importar o relatório oficial CSV da **aba Alunos** do Eduzz Membros, primeiro com pré-visualização e só depois aplicação administrativa; futura API/webhook deve alimentar a mesma camada de matrículas.

## Colunas documentadas pela Eduzz
- `ID Aluno`
- `Nome do aluno`
- `E-mail do aluno`
- `Telefone do aluno` (opcional; evitar importar se não necessário)
- `Curso`
- `Status`
- `Progresso` (não necessário para licença)
- `Data de conclusão` (não é data de vencimento!)
- `Emitiu certificado` (não necessário para licença)

Fonte oficial: https://ajuda.eduzz.com/como-acessar-os-relat%C3%B3rios-do-nutror-e-acompanhar-as-m%C3%A9tricas-dos-meus-cursos-e-alunos-

## Identidade e autorização — decisões
1. Eduzz é fonte de **matrícula**, não emissor do token ChatGPT.
2. Usuário Auth Supabase faz login no próprio fluxo OAuth; relacionar `auth.users.id` ao aluno **por vínculo verificado**, nunca automaticamente só por um nome/email informado em uma ferramenta MCP.
3. Uma linha por `(origem='eduzz', id_aluno, curso)`; mesclar com chaves externas estáveis e/ou e-mail normalizado, preservando a chave original.
4. Mapa `curso Eduzz -> produto Connect` configurável e explícito; curso desconhecido = pendente, **não** liberar.
5. `Status` deve ser normalizado usando valores encontrados no arquivo real. Status desconhecido = pendente, **não** liberar. Não converter ausência de aluno em revogação.
6. Relatório de alunos não contém necessariamente validade nem evento financeiro; não inferir validade de `Data de conclusão`. Para assinaturas, cancelamento e reembolso consultar vendas/eventos apropriados.
7. Não editar a lista de clientes OAuth/hook Supabase existentes durante essa importação.

## Importação administrativa (fluxo)
- Upload CSV (UTF-8, delimitador detectado, limite de tamanho, neutralização de fórmula CSV em logs/exportações).
- Exibir prévia e contadores: linhas lidas, novas, já cadastradas, status alterado, cursos sem mapeamento, linhas inválidas.
- Dry-run padrão. Somente usuário administrador autoriza aplicação, com registro de responsável, data e hash do arquivo; não salvar arquivo completo sem necessidade.
- Upsert idempotente por aluno+curso; não gerar senhas nem tokens no processo.
- Não conceder automaticamente acesso a linhas sem comprovante de matrícula **ativa**.
- Importações futuras da API Eduzz devem chamar o mesmo serviço de atualização e revalidação.
- Base segregada por organização/produtora: não misturar futuras clientes/contas Eduzz; acesso do usuário ao conteúdo exige licença ativa da organização correta.

## Checklist técnico
- [ ] Receber um CSV real **com dados pessoais removidos** para conferir nomes exatos, codificação e valores de `Status`.
- [ ] Tabela de mapeamento de cursos Eduzz (IDs/títulos) para slugs Bio Humano, DAM, PET, Espíritos.
- [ ] Implementar parser/preview e endpoint administrativo protegido.
- [ ] Aplicar migração de alunos/licenças v2 e função de verificação em staging.
- [ ] Testar linhas repetidas, status suspenso/cancelado, curso desconhecido, matrícula sem expiração e arquivo parcial.
- [ ] Ligar à autenticação OAuth Connect para a primeira aluna piloto, mantendo fail-closed até aprovação.
