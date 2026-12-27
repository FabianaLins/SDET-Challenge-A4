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


## QA-02 — Movimentação de tarefa

**Classificação:** Defeito confirmado — inconsistência entre resposta da movimentação e estado consultado.

**Cenário:** Usuário autenticado como ana movimenta, por arraste real na interface, a tarefa 3 do projeto Aurora ("Validar fluxo de pagamento") de `todo` para `doing`.

**Resultado esperado:** Após a movimentação, a API deve retornar a tarefa com status `doing`, e consultas posteriores, inclusive após recarregar a página, devem manter esse estado.

**Resultado observado:**
- A interface realizou o arraste.
- A requisição PATCH foi enviada para `/api/projects/1/tasks/3`.
- O PATCH respondeu HTTP 200, com status `doing` e versão 2.
- O GET imediatamente posterior retornou `todo`, versão 1.
- O GET após reload também retornou `todo`, versão 1.
- O teste automatizado falhou na asserção `immediate.status === "doing"`.

**Evidência:** execução Playwright `QA-02 - Persistência da movimentação de tarefa`, ambiente isolado `http://127.0.0.1:4344`, versão 4.0.0.

**Análise do teste legado:** a asserção antiga verifica somente o status presente no corpo da resposta do PATCH. Não consulta novamente a tarefa e, portanto, permite que uma inconsistência de persistência passe despercebida.

**Risco:** usuário pode acreditar que uma tarefa foi movimentada, mas o estado apresentado após nova consulta ou recarga não refletir a alteração.

**Limitação:** as evidências confirmam a inconsistência, mas não identificam a camada responsável pela causa.

**Próximo passo:** investigar a divergência entre atualização e consulta, verificando persistência e consistência dos dados.




## QA-04 — Indicador de progresso

**Classificação:** Defeito confirmado — divergência nos indicadores de total e progresso.

**Cenário:** Consulta inicial das tarefas do projeto Aurora pela API GET `/api/projects/1/tasks`, na versão 4.0.0, utilizando a massa restaurada.

**Regra esperada:** Considerar somente tarefas raiz não canceladas. O progresso deve ser a média aritmética dos percentuais dessas tarefas, arredondada para o inteiro mais próximo. Sem tarefas elegíveis, o progresso deve ser zero.

**Resultado esperado:**
- Total: 8 tarefas.
- Concluídas: 3 tarefas.
- Progresso: 49%.

**Resultado observado:**
- API informou total 9.
- API informou 3 concluídas.
- API informou progresso de 43%.
- Cálculo independente com as 8 tarefas elegíveis resultou em 49%.

**Exclusões justificadas:**
- IDs 9 e 10: tarefas filhas da tarefa 2.
- ID 11: tarefa cancelada.

**Evidência:** execução Playwright `QA-04 - Validar indicador de progresso do projeto`, ambiente isolado 4344, versão 4.0.0. O teste falhou na comparação entre o progresso calculado e o informado pela API.

**Análise:** O indicador de concluídas coincide com a regra esperada. Total e progresso divergem. A inclusão indevida de tarefas filhas é uma hipótese compatível com os resultados, mas a causa interna ainda não foi comprovada.

**Risco:** dashboards e relatórios podem apresentar quantidade e percentual de progresso incorretos.

**Próximo passo:** investigar os critérios utilizados pela API para contabilizar tarefas e calcular o progresso.



## QA-06 — Demora para abrir o quadro

**Classificação:** Inconclusivo.

**Relato:** Durante um acesso remoto, o quadro levou quase oito segundos para abrir. O suporte suspeitou de lentidão no banco de dados.

**Regra/critério:** A evidência deve permitir identificar o comportamento e sustentar a decisão de liberação. Uma suspeita de causa não equivale à comprovação de defeito.

**Resultado esperado da triagem:** Identificar o que pode ser concluído, as lacunas de evidência e o próximo passo de investigação.

**Resultado observado:** Existe apenas um relato de demora próxima de oito segundos em um acesso remoto. Não foram fornecidos registros de tempo, traces, logs, métricas do banco ou repetições do cenário.

**Evidência/lacuna:** Relato do suporte. Não há medição independente nem evidência que permita atribuir a demora ao banco de dados.

**Risco:** Uma lentidão recorrente pode prejudicar a experiência e a produtividade dos usuários.

**Próximo passo:** Reproduzir a abertura do quadro em condições controladas, medir o tempo total e o tempo das requisições na aba Network, correlacionando os resultados com logs da aplicação e métricas do banco.

**Decisão de liberação:** Não bloquear a versão 4.0.0 exclusivamente com base nesse relato. Manter o risco registrado e reavaliar a decisão caso medições confirmem lentidão recorrente e relevante.

**Limite da investigação:** Não foi realizado teste de carga, conforme orientação do desafio.



## Registro de execução — Rodada 01

- Data: 27/12/2026
- Ambiente: isolado
- BASE_URL: http://127.0.0.1:4344
- Versão da aplicação: 4.0.0
- Massa: inicial, restaurada pelo reset.mjs 4.0.0
- Ferramenta: Playwright
- Workers: 1
- Testes executados: QA-02, QA-04 e QA-10
- Resultado: 3 testes, 1 aprovado e 2 reprovados
- Erros de execução: 0
- Testes ignorados: 0
- Relatório: reports/round-01/results.xml
- SHA do último commit-base: 7e55dcab838e0212fe289f97b9718d7ce9f6d536
- Observação: a execução utilizou alterações locais ainda não commitadas. O SHA acima não identifica sozinho todo o conteúdo executado.

### Resultado por cenário

- QA-02: falha confirmada. PATCH respondeu `doing`, mas GET imediato e após reload retornaram `todo`.
- QA-04: falha confirmada. Total esperado 8, API retornou 9; progresso esperado 49%, API retornou 43%. Indicador de concluídas correto: 3.
- QA-10: aprovado. Marco permaneceu em 15/03/2027; folga passou de 3 para 0 dias.

### Parecer da rodada

A versão 4.0.0 não deve ser liberada sem correção ou aceitação formal dos riscos dos defeitos confirmados em QA-02 e QA-04.
