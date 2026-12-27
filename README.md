
# SDET Challenge

## Requisitos

- Node.js 22+
- Docker Desktop com Docker Compose
- Git
- Imagem Docker fornecida pelo desafio

## Instalação

Na raiz do projeto, instale as dependências:

```bash
npm ci
```

Instale o navegador do Playwright:

```bash
npx playwright install chromium
```

## Inicialização do ambiente

Carregue a imagem fornecida pelo desafio:

```bash
docker load -i images.tar
```

Inicie os serviços:

```bash
docker compose up -d --wait
```

Verifique a disponibilidade da aplicação:

```text
http://127.0.0.1:4340/api/ready
```

## Ambiente isolado para testes

Restaure a massa inicial da versão desejada:

```bash
node reset.mjs 4.0.0
```

Configure as variáveis de ambiente.

PowerShell:

```powershell
$env:BASE_URL="http://127.0.0.1:4344"
$env:EXPECTED_VERSION="4.0.0"
```

A suíte valida a prontidão e a versão do ambiente antes e depois dos testes.

## Execução dos testes

Execute os três cenários automatizados:

```bash
npx playwright test
```

Ou:

```bash
npm test
```

Para executar um cenário isoladamente:

```bash
npx playwright test tests/qa-10.spec.js
npx playwright test tests/qa-02.spec.js
npx playwright test tests/qa-04.spec.js
```

## Relatórios

## Relatórios

O Playwright gera:

- Relatório de execução no terminal.
- Relatório JUnit XML de cada rodada.

Evidências preservadas:

- Rodada 01: `reports/round-01/results.xml`
- Rodada 02: `reports/round-02/results.xml`

As duas execuções apresentaram os mesmos resultados:
3 testes, 1 aprovado e 2 reprovados.

Os relatórios devem ser preservados para consulta e reprodução dos resultados.

## Escopo

Foram automatizados exclusivamente:

- QA-10 — Recalculo do cronograma.
- QA-02 — Persistência da movimentação de tarefa.
- QA-04 — Indicadores do projeto.

O QA-06 foi tratado por triagem escrita, sem automação ou teste de carga.

## Observações

- Não executar a suíte legada como parte dos três cenários de regressão.
- Não utilizar dados de produção.
- O reset do ambiente isolado restaura a massa e descarta alterações anteriores nesse banco.
- A versão esperada deve ser informada por `EXPECTED_VERSION`.
