# Regra de catálogo — códigos inexistentes (todas as IAs)

## Princípio aprovado
Não interpretar nem fabricar conteúdos para números sem correspondência nos materiais oficiais do curso. Um campo vazio não é resposta adequada.

Exemplos reais de saída desejada:
- **DAM, áreas sistêmicas 1, 4, 5:** responder os conteúdos existentes de 1 e 4; acrescentar aviso: **"Área sistêmica 5: não existe nos materiais do curso DAM."**
- **Bio Humano, par emocional 999:** **"Par emocional 999: não existe nos materiais do curso bio-humano."**
- **Espíritos e Miasmas, portal 999:** **"Portal 999: não existe nos materiais do curso espiritos-miasmas."**

## Tratamento técnico
- Consulta de arquivo no GitHub recebe HTTP **404** ou conteúdo inteiramente vazio: não encontrado, com objeto `{categoria,codigo,motivo:"nao_existe_nos_materiais_do_curso"}` na resposta e aviso legível em `resultado`.
- Arquivo encontrado HTTP 200: preservar integralmente seu conteúdo original.
- Resposta GitHub **403, 429, 5xx** ou erro de rede: sinalizar **consulta temporariamente indisponível**, `retry:true`. NUNCA declarar inexistência em caso de falha técnica.
- Consultas parcialmente válidas exibem conteúdos existentes **e** avisos dos números ausentes, sem perder os demais campos.
- Ordenação estável de categorias/códigos depois do carregamento paralelo.
- Contrato aplicável às categorias das quatro IAs, incluindo pares emocionais, sistemas/pares, protocolos, cartas, mantras, áreas, ativações e desativações.

## Implementação preparada (NÃO publicada em produção)
- `ser-magnetico-api/services/githubService.js`: nova função estrita `consultarItemCatalogoGitHub`; leitores antigos preservados.
- `ser-magnetico-api/api/rastreio.js`: avisos `naoEncontrados`, mensagens explícitas e indisponibilidade distinta.
- `ser-magnetico-mcp-dam-piloto/api/mcp-oauth.js`: descrição da ferramenta atualizada para apresentar ausências sem inventar textos.
- `ser-magnetico-api/tests/itensInexistentes.test.js`: 7 testes aprovados com área sistêmica 5, par 999, portal 999, ausência total, arquivo vazio e falha temporária.
- GitHub Actions: 78 testes Connect + 7 testes de catálogo, todos passaram (run 52050308419).

## Publicação segura
Essa API é compartilhada por múltiplos plugins, incluindo Bio Humano (em revisão). Mudanças permanecem na branch `feat/ser-magnetico-connect-multiusuario`. Antes de publicar no backend compartilhado, conferir preview e repetir consultas positivas e negativas em cada curso; não alterar produção sem validação controlada. Não alterar os arquivos originais no repositório `Carlos-Soto-MKT/IAs-Ser-Magnetico` para fabricar um arquivo para a área inexistente 5.
