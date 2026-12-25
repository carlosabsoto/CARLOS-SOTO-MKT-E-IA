# Sessão autenticada → matrícula Eduzz → permissão (HML)

## Implementado
- Migração `010_eduzz_session_entitlement_hml.sql` adiciona:
  - `sm_connect_hml.avaliar_email_snapshot_v2(email,produto)` como avaliador privado de dados fictícios, sem EXECUTE para papéis comuns;
  - `public.sm_connect_hml_minha_permissao_v2(produto)`, RPC **sem parâmetro de aluna**, que obtém a identidade por `auth.uid()` e consulta `auth.users` para validar e-mail confirmado, conta não anônima, não removida e não banida.
- A matrícula correspondente é determinada exclusivamente pelo e-mail **verificado no Supabase Auth**, nunca pelo texto da conversa ou um campo do CSV enviado pela aluna.
- Regras de negativa: e-mail desconhecido, duplicidade de alunos no mesmo snapshot, e-mails inconsistentes para o mesmo aluno, matrícula cancelada, produto ausente, conta sem confirmação, conta suspensa, sessão ausente.
- O gateway HML `services/stagingAccess.js` só consulta `sm_connect_hml_minha_permissao_v2` com `SER_MAGNETICO_HML_ENTITLEMENT_MODE=eduzz_fixture`, além de exigir `SER_MAGNETICO_HML_GATE_ENABLED=true`, um cliente OAuth fixo, assinatura, audiência, claims JWT e e-mail Auth confirmado com domínio fictício `@example.invalid`.

## Testes realizados
- Banco SQL: duas permissões ativas, outro usuário negado, outra IA negada, DAM cancelado e Bio ausente negados; sem sessão, RPC retorna false. Escritas temporárias revertidas via ROLLBACK.
- Node.js: testes de modos de licença fictícia, incluindo rejeição de domínios reais e subdomínios.
- Acesso RPC anônimo revogado e não há inclusão de alunas nem administradoras reais.
- O teste real com token OAuth e PostgREST ainda **não foi concluído**, inclusive a compatibilidade da audiência do token do Connect com Data API. Não anunciar como homologação ponta a ponta.
- Nenhum dos 4 plugins oficiais ou hook OAuth de produção foi alterado.

## Pendente
1. Registrar cliente OAuth único do Connect (aplicação pública) com callback exato do ChatGPT.
2. Habilitar audiência da aplicação no hook com revisão de mudança independente, preservando clientes oficiais.
3. Confirmar se Supabase PostgREST aceita o JWT do recurso no RPC. Se não, validar abordagem no servidor com token validado e segredo protegido, sem expor service_role ao navegador.
4. Para dados reais: isolar dados de homologação, definir modelagem real de matrículas e cancelamentos, políticas de proteção de dados e processo de autorização que não dependa de `@example.invalid`.
5. Publicar a versão revisada na Vercel, liberar acesso externo ao endpoint de forma deliberada e executar fluxo com conta piloto.

## Princípio SynergIA
A administradora importa; o Connect identifica a matrícula; a aluna usa somente as IAs adquiridas. `Como pode ser mais fácil?`
