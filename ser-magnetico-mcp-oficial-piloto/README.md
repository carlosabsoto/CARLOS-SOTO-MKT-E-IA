# Ser Bio Humano — MCP OFICIAL — PILOTO PRIVADO

Este é um **projeto Vercel separado** do Demo e da API oficial. Oferece somente a ferramenta `executarRastreioBioHumano`; o backend faz uma única chamada HTTPS à API existente, recuperando o conteúdo oficial do curso. Nenhum resultado técnico é gerado localmente.

## Segurança
- Este servidor exige Bearer token em `SER_MAGNETICO_MCP_TOKEN` (mínimo de 24 caracteres). Sem token configurado, retorna HTTP 503. Requisições sem token válido retornam 401.
- Não coloque o token em GitHub, URL, chat ou arquivo `mcp.json`.
- Somente para **homologação privada pelo criador**; não distribuir esse segredo para alunas. A distribuição final exige autenticação individual via OAuth.
- Não enviar nomes nem dados clínicos identificáveis nos rastreios. Os textos oficiais do curso não representam prova clínica de eficácia.
- Manter o Demo como está. Não alterar o projeto Vercel da API existente.

## Publicação em projeto novo
1. No PowerShell com checkout da branch `feat/ser-magnetico-mcp-bio-humano`, entre em `ser-magnetico-mcp-oficial-piloto`.
2. Execute `npm install` e `npm test`.
3. Execute `npx vercel`. Escolha **Create new project** chamado `ser-magnetico-mcp-oficial-piloto`, diretório `./`.
4. Em Vercel → novo projeto → Settings → Environment Variables, crie `SER_MAGNETICO_MCP_TOKEN` com valor criptograficamente aleatório e `SER_MAGNETICO_API_URL=https://novas-ias-ser-magnetico.vercel.app/api/rastreio`.
5. Redeploy no projeto **novo** após criar variáveis. Para ter um URL estável, use `npx vercel --prod` apenas neste projeto novo e confirme o alias `https://ser-magnetico-mcp-oficial-piloto.vercel.app/mcp` se Vercel de fato o atribuir.
6. O endpoint GET sem token deve responder 401; POST MCP com token valido deve responder a initialize/tools/list. Não confirme sucesso apenas pelo GET.
7. Para conectar ao ChatGPT, use Plugin com `mcp.json` configurado `auth.type=api_key` e `headerScheme=bearer`. A credencial é fornecida na tela de conexão, não no arquivo. Esse método serve ao piloto privado, **não à submissão pública**. Se essa conexão não estiver disponível no ChatGPT da conta, optar por OAuth; nunca remover autenticação para acesso a dados reais.

## Teste oficial
`paresEmocionais=[14,15,16,28]`, `sistemas=[3]`, `paresSistema=[{sistema:3,par:2},{sistema:3,par:4}]`; demais arrays vazios. O servidor retorna os blocos originais na ordem, sem interpretação.
