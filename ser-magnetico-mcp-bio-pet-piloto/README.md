# Ser Magnético Bio PET — MCP independente
Fonte original: `Carlos-Soto-MKT/IAs-Ser-Magnetico/BIO-ANIMAL`.
Rota MCP: `https://ser-magnetico-mcp-bio-pet-piloto.vercel.app/mcp-oauth`.
Ferramenta: `executarRastreioBioPET`.
Entrada: `paresEmocionais`, `reservatorios`, `rastreioGeral`, `sistemas`, `paresSistema: [{sistema,par}]`.
Consulta POST `https://novas-ias-ser-magnetico.vercel.app/api/rastreio` com `curso: "bio-animal"`.
Sem criação de novos textos: apresenta exclusivamente blocos oficiais encontrados.

## Deploy (projeto novo e isolado)
Criar projeto Vercel com Root Directory `ser-magnetico-mcp-bio-pet-piloto`; usar o domínio exato acima ou atualizar as duas constantes em `services/oauthGate.js` antes do deploy. Definir:
- `SER_MAGNETICO_OAUTH_ISSUER`: mesmo emissor OAuth Supabase validado no DAM.
- `SER_MAGNETICO_OAUTH_JWKS_URL`: URL JWKS validada.
- `SER_MAGNETICO_OAUTH_ALLOWED_SUBS`: UUID do usuário de teste autorizado no Supabase.
- `SER_MAGNETICO_OAUTH_ALLOWED_CLIENT_IDS`: OAuth client_id novo do ChatGPT deste aplicativo, após criado.
- `SER_MAGNETICO_ACCESS_MODE=static` enquanto permissões da matrícula Bio PET não estiverem ligadas.
O Access Token Hook da central Supabase precisa mapear apenas os client_ids desta aplicação para a audiência MCP desta URL; preservar mapeamentos Bio Humano e DAM. Não compartilhar tokens ou client secrets.

Teste: `npm install && npm test`. Homologação: pares emocionais 1 e 15, reservatório 3, sistema 1 com pares 3 e 4.
**Estado:** código em branch de desenvolvimento, deployment/OAuth/ChatGPT ainda pendentes.