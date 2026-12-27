
const { test: base, expect } = require("@playwright/test");

const BASE_URL = process.env.BASE_URL;
const EXPECTED_VERSION = process.env.EXPECTED_VERSION;

async function verifyEnvironment(request, moment) {
  expect(BASE_URL, "BASE_URL precisa estar configurada").toBeTruthy();
  expect(
    EXPECTED_VERSION,
    "EXPECTED_VERSION precisa estar configurada"
  ).toBeTruthy();

  const response = await request.get(`${BASE_URL}/api/ready`);

  expect(response.status(), `Falha na prontidão ${moment}`).toBe(200);

  const data = await response.json();

  expect(data.ready, `Ambiente não está pronto ${moment}`).toBe(true);

  expect(
    data.version,
    `Versão inesperada ${moment}`
  ).toBe(EXPECTED_VERSION);
}

const test = base.extend({
  environmentCheck: [
    async ({ request }, use) => {
      await verifyEnvironment(request, "antes do teste");

      try {
        await use();
        } 
        finally {
        await verifyEnvironment(request, "depois do teste");
        }
    },
    { auto: true },
  ],
});

module.exports = { test, expect };
