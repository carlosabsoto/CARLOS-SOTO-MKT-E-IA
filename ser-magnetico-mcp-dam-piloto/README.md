# Ser Magnético DAM — piloto técnico independente

Status: **primeira fundação no GitHub; não implantado, não publicado, testes ainda não executados em ambiente local**.

## Fonte oficial
Catálogo no repositório [IAs-Ser-Magnetico](https://github.com/Carlos-Soto-MKT/IAs-Ser-Magnetico), pastas DAM/CARTAS, DAM/AREAS-SISTEMICAS, DAM/AREAS-DE-ATUACAO, DAM/DESATIVACOES e DAM/ATIVACOES. Há registros anteriores de leitura pela API `https://novas-ias-ser-magnetico.vercel.app/api/rastreio` (POST `{curso:"dam",dados:{...}}`).

A implementação consulta a API oficial e não inventa significados. **A forma exata da resposta atual do agregador precisa ser validada ponta a ponta antes de expor uma ferramenta MCP.**

## Campos do rastreio
- `cartas`: Carta da Consciência / Carta do Campo, conforme nomenclatura da formação.
- `areasSistemicas`: uma ou várias.
- `areasDeAtuacao`: uma ou várias.
- `desativacoes`: códigos numéricos.
- `ativacoes`: códigos numéricos.

O texto deve reproduzir todos os blocos oficiais, mantendo pergunta, consciência, área e orientações na íntegra. Evitar falsas alegações médicas e não representar o material como diagnóstico/tratamento clínico.

## Próximos checkpoints
1. Rodar `node --test tests/*.test.js` nesta pasta.
2. Confirmar contrato real do agregador DAM com consulta demonstrativa, sem dados pessoais.
3. Criar endpoint MCP remoto DAM dedicado, reusando o padrão de segurança OAuth do piloto Bio Humano; não apontar o DAM para o MCP Bio Humano já publicado.
4. Vincular autorização a `dam-rapido` na central Supabase, não à matrícula de Bio Humano; validar aluna autorizada e bloqueada.
5. Deploy isolado e varredura `tools/list`, testes completos com conta demonstrativa.
6. Montar ZIP de submissão usando padrões validados (páginas institucionais, ícone, categoria, exemplos positivos/negativos, vídeo, credenciais de revisão, anotações MCP e verificação de domínio). Não divulgar o DAM antes de validar a fonte e os direitos de distribuição.

## Reutilização segura
O DAM deverá ter **seu próprio endpoint MCP** e client/OAuth autorizado; compartilhar apenas a central de identidade e a infraestrutura reutilizável. A versão Bio Humano em revisão não é alterada.
