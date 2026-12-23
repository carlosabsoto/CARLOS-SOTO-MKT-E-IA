# Ser Magnético Espíritos e Miasmas — MCP independente
Fonte original: `Carlos-Soto-MKT/IAs-Ser-Magnetico/ESPIRITOS`.
Rota MCP: `https://ser-magnetico-mcp-espiritos-piloto.vercel.app/mcp-oauth`.
Ferramenta: `executarRastreioEspiritosMiasmas`.
Entrada: `portais`, `pactos`, `espiritos`, `energias`, `associacoes`, `miasmas`, `mantras` (opcional).
Consulta POST `https://novas-ias-ser-magnetico.vercel.app/api/rastreio` com `curso: "espiritos-miasmas"`.
Sem geração de textos: consulta exclusivamente materiais originais existentes.

## Deploy (projeto novo e isolado)
Criar projeto Vercel com Root Directory `ser-magnetico-mcp-espiritos-piloto`; usar domínio exato acima ou ajustar constantes em `services/oauthGate.js`. Definir:
- `SER_MAGNETICO_OAUTH_ISSUER` e `SER_MAGNETICO_OAUTH_JWKS_URL` a partir do servidor DAM funcional.
- `SER_MAGNETICO_OAUTH_ALLOWED_SUBS`: UUID Supabase autorizado.
- `SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS`: novo client_id OAuth do ChatGPT para este aplicativo.
- `SER_MAGNETICO_ACCESS_MODE=static` durante testes.
Configurar novo client_id no Access Token Hook com audiência própria, preservando outros produtos.

Teste: `npm install && npm test`. Homologação: códigos 1 nas seis categorias.
**Estado:** código em branch de desenvolvimento, deployment/OAuth/ChatGPT ainda pendentes.