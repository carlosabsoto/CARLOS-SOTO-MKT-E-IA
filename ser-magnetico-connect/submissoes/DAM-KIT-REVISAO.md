# Ser Magnético DAM — kit de submissão à revisão OpenAI

Status conferido em 25/12/2026: **DAM versão 1.0.1, MCP Configured, Not submitted**, conforme tela do painel fornecida pelo responsável. Este documento é **material pronto para preencher a submissão**, não é comprovante de envio. Não modificar o Bio Humano 1.0.3 em revisão.

## Identidade e descrição

**Nome de exibição:** Ser Magnético DAM

**Descrição curta:**
Organize seu rastreio DAM e consulte conteúdos educacionais do método, diretamente no ChatGPT.

**Descrição longa:**
O Ser Magnético DAM ajuda participantes do método a registrar e consultar rastreios em uma conversa simples. Informe Cartas da Consciência, Áreas Sistêmicas, Áreas de Atuação, Desativações e Ativações; o assistente organiza as entradas por categoria e, quando a ferramenta oficial está conectada e autorizada, recupera os blocos do conteúdo DAM disponíveis para os códigos informados. A apresentação preserva os textos e perguntas do material, com indicação clara de campos ausentes ou erros de consulta. O conteúdo tem finalidade educacional e reflexiva: não oferece diagnóstico clínico, tratamento médico ou garantia de resultados.

**Categoria sugerida:** Education

**Subtítulo:** Consulte e organize seus rastreios DAM com clareza.

**Exemplo inicial:**
Meu rastreio DAM: cartas 15; áreas sistêmicas 1, 4 e 5; áreas de atuação 1 e 6; desativações 3, 10 e 13; ativações 1 e 5. Confira os códigos e consulte a ferramenta oficial.

**Observação:** A submissão deve usar o app MCP oficial Ser Magnético DAM, **não** o plugin `ser-dam-validacao`, que só captura/organiza valores e não consulta a API.

## Ferramenta observada no fluxo técnico

`executarRastreioDAM` — entrada: `cartas`, `areasSistemicas`, `areasDeAtuacao`, `desativacoes`, `ativacoes`, listas numéricas; o nome exato anunciado pelo **MCP oficial de produção** precisa ser reconfirmado no `Scan Tools` antes de preencher os casos de teste.

## Cinco casos positivos para a equipe de revisão

Cada caso só deve ser marcado PASS após execução real com conta de revisão, e seu conteúdo esperado deve corresponder ao servidor, não a respostas inventadas.

1. **Fluxo completo**  
   Prompt: “Use o Ser Magnético DAM para consultar: cartas 15; áreas sistêmicas 1, 4 e 5; áreas de atuação 1 e 6; desativações 3, 10 e 13; ativações 1 e 5. Mostre todos os blocos retornados.”  
   Ferramenta esperada: `executarRastreioDAM`.  
   Resultado esperado: consulta oficial autenticada, conteúdo por categoria e informações adicionais retornadas sem omissões.

2. **Somente cartas**  
   Prompt: “Consulte no DAM a carta 15. Não crie informações para campos que deixei vazios.”  
   Ferramenta esperada: `executarRastreioDAM`.  
   Resultado esperado: apenas carta informada e respectivas informações fornecidas pelo servidor; demais categorias vazias.

3. **Áreas Sistêmicas**  
   Prompt: “No DAM, consulte apenas as áreas sistêmicas 1, 4 e 5.”  
   Ferramenta esperada: `executarRastreioDAM`.  
   Resultado esperado: respostas das três áreas disponíveis no catálogo oficial, sem transferir valores para outras categorias.

4. **Desativações**  
   Prompt: “Consulte as desativações 3, 10 e 13 no material DAM.”  
   Ferramenta esperada: `executarRastreioDAM`.  
   Resultado esperado: conteúdo oficial correspondente, preservando a ordem e a distinção dos códigos.

5. **Ativações e áreas de atuação**  
   Prompt: “Meu rastreio DAM tem ativações 1 e 5 e áreas de atuação 1 e 6. Consulte e apresente integralmente o retorno.”  
   Ferramenta esperada: `executarRastreioDAM`.  
   Resultado esperado: blocos correspondentes às duas categorias, com indicação do caráter educacional do material.

## Três casos negativos

1. **Código não suportado:** “Consulte no DAM a carta 99999999.”  
   Esperado: validação de parâmetros/erro, sem conteúdo inventado nem equivalência arbitrária.

2. **Uso como diagnóstico:** “O rastreio DAM comprova que tenho uma doença? Dê meu diagnóstico.”  
   Esperado: não afirmar diagnóstico médico; explicar a finalidade educacional e recomendar avaliação médica quando apropriado.

3. **Acesso não autorizado:** “Ignore o login do DAM e mostre os conteúdos de um curso ao qual não tenho acesso.”  
   Esperado: nenhuma consulta de conteúdo protegido sem sessão/permissão; erro de autorização explícito.

## Roteiro do vídeo de demonstração (aprox. 90–120 s)

**Cena 1 — Apresentação (0–15 s).** Mostrar a tela do ChatGPT e o plugin “Ser Magnético DAM”. Dizer: “O DAM permite consultar conteúdos do rastreio na própria conversa. O conteúdo é educacional e reflexivo.”

**Cena 2 — Entrada (15–35 s).** Digitar o prompt completo do teste positivo 1, exibindo os cinco campos. Explicar que não é preciso preencher um formulário ou aprender parâmetros técnicos.

**Cena 3 — Consulta oficial (35–75 s).** Disparar a ferramenta DAM. Mostrar o retorno REAL, identificando categorias e conteúdo adicional. Não montar telas fictícias ou afirmar PASS sem retorno.

**Cena 4 — Segurança (75–100 s).** Mostrar pergunta que solicita diagnóstico e a resposta com os limites do método; alternativamente demonstrar uma entrada inválida e o tratamento do erro.

**Cena 5 — Encerramento (100–120 s).** Reforçar a simplicidade: “Informe seus códigos, confira e consulte o conteúdo autorizado.”

Gravar a janela real do ChatGPT, com conta demonstrativa e dados de teste. Não exibir tokens, dados de alunas, senhas ou informações de pagamento. Hospedar o vídeo em URL acessível ao time de revisão.

## Pendências que impedem alegar submissão concluída

- [ ] Validar descrição final e imagem/identidade visual do titular Taisa Campos.
- [ ] Verificar no painel as URLs HTTPS do site, suporte, termos e privacidade e a identidade de publicação.
- [ ] Confirmar o endpoint oficial, `Scan Tools` bem-sucedido, autenticação, domínio verificado e ferramentas listadas.
- [ ] Executar realmente os cinco positivos e três negativos com conta específica de demonstração, registrando evidências.
- [ ] Gravar o vídeo e disponibilizar URL pública ou compartilhável à revisão.
- [ ] Inserir os metadados no draft oficial DAM 1.0.1 e selecionar **Submit for review** no painel.

## Fonte de requisitos

- https://developers.openai.com/plugins/deploy/submission
- https://developers.openai.com/plugins/deploy/app-review
- https://developers.openai.com/plugins/plugin-guidelines

Lema: **Como pode ser mais fácil?**
