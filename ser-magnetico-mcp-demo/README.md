# Ser Bio Humano — MCP Demonstrativo Isolado

Este diretório é um **projeto Vercel independente**. Não contém tokens nem código da API real. Responde somente com textos fictícios.

## Implantar
1. Na Vercel, crie um **novo projeto**, importando o repositório `carlosabsoto/CARLOS-SOTO-MKT-E-IA`.
2. Configure **Root Directory** como `ser-magnetico-mcp-demo`.
3. Selecione a branch `feat/ser-magnetico-mcp-bio-humano` para a implantação de teste; para obter um domínio público de produção, configure essa branch como Production Branch no projeto **novo**, ou use uma cópia deste diretório em uma branch de produção dedicada.
4. Em **Deployment Protection** do projeto **novo**, use acesso público (None) somente para a demo fictícia. **Não altere a proteção do projeto existente**.
5. A URL do MCP termina em `/mcp`. Em ChatGPT → Plugins → Add custom MCP server, informe essa URL e selecione **No authentication**.

## Limites
- Não envia rastreios para GitHub, Vercel API principal ou outro backend.
- Não utilizar com dados pessoais nem em atendimento terapêutico.
- Quando o plugin real estiver pronto, use o endpoint com autenticação individual; não reaproveite este endpoint demonstrativo.
