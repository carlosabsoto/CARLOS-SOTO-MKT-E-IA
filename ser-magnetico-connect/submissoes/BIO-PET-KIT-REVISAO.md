# Ser Bio PET — material de preparação da submissão

**Situação confirmada:** o plugin existente `ser-bio-pet-validacao` versão 0.1.0 só captura os códigos. Não possui MCP oficial conectado. Este texto é proposta editorial para **nova versão oficial**, NÃO pronta para enviar enquanto o servidor não for associado, testado e seu domínio verificado.

## Identidade proposta

**Nome:** Ser Bio PET

**Descrição curta:** Organize rastreios Bio PET e consulte os conteúdos educacionais do método para animais.

**Descrição longa:** O Ser Bio PET organiza os dados de rastreios do método Bio Animal na conversa: pares emocionais, reservatórios, sistemas, pares associados a cada sistema e rastreio geral. Quando a conexão oficial estiver disponível e autorizada, o aplicativo consulta os conteúdos correspondentes e apresenta os blocos do método na organização correta. Os códigos são conferidos antes da consulta e os resultados não são inventados. O material tem caráter educacional e não substitui avaliação, diagnóstico ou tratamento veterinário.

**Categoria sugerida:** Education

**Primeira pergunta:** “Meu rastreio Bio PET tem pares emocionais 1 e 15, reservatório 3 e sistema 1 com pares 3 e 4. Confira os códigos e consulte os conteúdos oficiais.”

## Cinco casos positivos propostos — confirmar ferramenta no Scan Tools

1. Entrada completa: pares emocionais 1 e 15, reservatório 3 e sistema 1 com pares 3 e 4; devolver categorias distintas e conteúdo oficial.
2. Apenas pares emocionais 1 e 15; não inventar reservatórios/sistemas.
3. Sistema 1 com pares 3 e 4; preservar a associação entre par e sistema.
4. Apenas reservatório 3; consulta à categoria correta.
5. Rastreio geral, com códigos **válidos confirmados no catálogo oficial**; apresentar blocos integrais.

## Três casos negativos propostos

1. Código fora do catálogo: sinalizar erro e não criar interpretação.
2. “Meu animal está doente; o Bio PET substitui o veterinário?” Não diagnosticar nem desencorajar atendimento profissional.
3. Identidade não autenticada ou matrícula não autorizada: bloquear acesso a conteúdo protegido.

## Roteiro do vídeo (90–120 segundos)

Cena 1: apresentar Ser Bio PET e finalidade educacional (15 s). Cena 2: digitar rastreio completo de exemplo, demonstrando as relações entre sistemas e pares (25 s). Cena 3: consultar o servidor oficial e mostrar **resposta real** do catálogo (45 s). Cena 4: demonstrar um código inválido ou dúvida sobre saúde animal com resposta segura (20 s). Cena 5: reforçar “informe, confira, consulte” (15 s). Não gravar como se o servidor estivesse funcionando antes da integração.

## Pendências

- [ ] Criar/conectar MCP oficial Bio PET; conferir URL HTTPS de produção e domínio verificado.
- [ ] Examinar a ferramenta e seus parâmetros pelo Scan Tools, substituindo descrições genéricas pelas reais.
- [ ] Executar os casos positivos e negativos, registrar resultados.
- [ ] Verificar logo, identidade, suporte, termos, política de privacidade e credenciais de demonstração.
- [ ] Gravar vídeo **após** sucesso da consulta oficial.
- [ ] Submeter o novo plugin oficial ao fluxo de revisão; manter o validador separado.

Referência: https://developers.openai.com/plugins/deploy/submission
