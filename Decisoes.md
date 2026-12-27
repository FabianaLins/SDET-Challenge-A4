# Decisões — SDET Challenge A4

## QA-10 — Previsão anterior à consulta da API

### Dados e premissas

- Início do projeto: 01/03/2027.
- Calendário: segunda a sexta-feira.
- Feriado considerado: 10/03/2027.
- O primeiro dia útil da atividade conta na duração.
- Dependência FS: a sucessora começa no próximo dia útil após o término da predecessora.
- A atividade 4 é um marco de duração zero e depende das atividades 2 e 3.

### Previsões

| Duração da atividade 3 | Marco 4 previsto | Último início permitido da atividade 3 | Folga |
|---|---|---|---|
| 6 dias úteis | 15/03/2027 | 04/03/2027 | 3 dias úteis |
| 9 dias úteis | 15/03/2027 | 01/03/2027 | 0 dias úteis |

### Cálculo

A atividade 1 começa em 01/03 e termina em 09/03, após 7 dias úteis.

A atividade 2 depende da atividade 1. Começa em 11/03, pois 10/03 é feriado, e termina em 12/03.

A atividade 3 começa em 01/03:
- Com 6 dias úteis, termina em 08/03.
- Com 9 dias úteis, termina em 12/03.

A atividade 4 depende das atividades 2 e 3. Como a atividade 2 termina em 12/03, o marco 4 ocorre no próximo dia útil: 15/03/2027.

Para 6 dias de duração na atividade 3, ela pode começar até 04/03 sem alterar o marco, resultando em 3 dias úteis de folga.

Para 9 dias de duração, ela precisa começar em 01/03, resultando em folga zero.

### Hipótese

O cronograma do sistema respeita o calendário informado, considera o primeiro dia útil na duração e interpreta as dependências FS como início da sucessora no próximo dia útil após o término da predecessora. A folga é calculada considerando também a restrição imposta pela atividade 2 sobre o marco 4.

### O que refutaria a hipótese

Uma divergência na data do marco 4 ou na folga da atividade 3, após confirmar que os mesmos dados, calendário e regras foram utilizados, refutaria nossa previsão e exigiria investigar a regra de cálculo aplicada pelo sistema.


## Resultado da investigação — QA-10

**Classificação: diagnóstico incorreto da expectativa / cronograma recalculado corretamente.**

### Evidências

Foram executadas as duas consultas autenticadas:

- `GET /api/projects/4/schedule`
- `GET /api/projects/4/schedule?activity=3&days=9`

Resultados observados:

| Indicador | Duração 6 dias | Duração 9 dias |
|---|---|---|
| Término da atividade 3 | 08/03/2027 | 12/03/2027 |
| Folga da atividade 3 | 3 dias úteis | 0 dias úteis |
| Início do marco 4 | 15/03/2027 | 15/03/2027 |

### Análise

O cronograma foi recalculado. A atividade 3 teve sua duração alterada de 6 para 9 dias úteis, seu término passou de 08/03 para 12/03 e sua folga foi reduzida de 3 para zero.

A atividade 2 também termina em 12/03. Como o marco 4 depende das atividades 2 e 3 por vínculos FS, sua data permanece em 15/03/2027.

Portanto, a permanência da data de inauguração não caracteriza defeito. A expectativa de que o marco necessariamente seria adiado não considera que a atividade 2 já determinava o mesmo limite.

### Resultado da automação

- Teste: `QA-10 - Recalculo do cronograma de Orbita`.
- Resultado: PASS.
- Consultas HTTP: ambas retornaram status 200.
- Validações de duração, término, folga e marco: aprovadas.

### Risco e próximo passo

Não foi identificado defeito no comportamento investigado. Recomenda-se manter a cobertura automatizada para proteger o cálculo de caminho crítico e folgas em futuras versões.

A investigação não representa, isoladamente, aprovação de toda a versão 4.0.0.