# Ser Magnético DAM — MCP piloto OAuth (não publicado)

Projeto isolado do Bio Humano, criado na branch `feat/ser-magnetico-mcp-dam`.

## Fonte oficial
- Repositório de conteúdo: `Carlos-Soto-MKT/IAs-Ser-Magnetico`, pasta `DAM/`.
- API existente: `POST https://novas-ias-ser-magnetico.vercel.app/api/rastreio`
- Exemplo de payload:
```json
{"curso":"dam","dados":{"cartas":[13],"areasSistemicas":[2],
"areasDeAtuacao":[8],"desativacoes":[22,26,42,53,60],
"ativacoes":[1,11,15]}}
```
- O MCP devolve `resultado[]` sem resumir ou reescrever os textos originais. A API continua sendo a fonte única.

## Testes locais
```powershell
cd "C:\Projetos\CARLOS-SOTO-MKT-E-IA"
git fetch origin
git switch feat/ser-magnetico-mcp-dam
cd ser-magnetico-mcp-dam-piloto
npm install
npm test
```

## Configuração para futura instância Vercel própria (NÃO ativar em produção sem testar)
- `SER_MAGNETICO_DAM_RESOURCE_URL`: URL canônica definitiva `https://<nova-instancia>.vercel.app/mcp-oauth` (mesma URL usada como audiência do JWT).
- `SER_MAGNETICO_OAUTH_ISSUER`: emissor Supabase do Ser Magnético.
- `SER_MAGNETICO_OAUTH_JWKS_URL`: JWKS do mesmo projeto.
- `SER_MAGNETICO_DAM_ALLOWED_CLIENT_IDS`: client_id **exclusivo do DAM**.
- `SER_MAGNETICO_DAM_ALLOWED_SUBS`: UUIDs permitidos (somente homologação com modo estático).
- `SER_MAGNETICO_DAM_ACCESS_MODE=database`: habilita checagem por matrícula em cada chamada, exigindo `SER_MAGNETICO_SUPABASE_PUBLISHABLE_KEY`; só depois de testar a conta demonstrativa e aprovação.
- `SER_MAGNETICO_DAM_API_URL` opcional: API oficial DAM diferente da URL padrão.

## Bloqueios antes do primeiro teste real
1. Criar um projeto Vercel **separado**, sem alterar o MCP Bio Humano que está em análise.
2. Criar novo OAuth client do DAM no Supabase. O hook de Access Token deve emitir `aud` igual à URL canônica desse novo MCP para o client_id do DAM, sem modificar o comportamento do cliente Bio Humano.
3. Criar/autorizar uma conta DEMO DAM com dados fictícios; conferir URLs de callback e emissão do JWT. **Não reutilizar segredo do Bio Humano em um pacote público.**
4. Testar um rastreio real completo e comparar os blocos retornados ao material oficial; conferir falhas, acesso negado e revogação.
5. Só depois adicionar endpoint de verificação de domínio com token emitido especificamente para o DAM e preparar submissão separada à OpenAI.

## Observações de segurança
A ferramenta `executarRastreioDAM` é somente leitura (MCP annotations: readOnlyHint=true, destructiveHint=false, openWorldHint=false). Consulta exclusivamente material do curso; não oferece diagnóstico médico nem tratamento. Sem `SER_MAGNETICO_DAM_RESOURCE_URL`, descoberta OAuth falha fechada. Sem client_id aprovado, conexão OAuth recusa o acesso.

## Diferença para o protótipo
O plugin privado `Ser-DAM Rápido 0.1` não usava uma base oficial e era apenas demonstração. Este novo MCP usa a API central existente e não atribui significados por inferência.
