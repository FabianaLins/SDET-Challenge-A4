
const { test, expect } = require("./helpers/environment");

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4344";

test("QA-04 - Validar indicadores do projeto", async ({ request }) => {
  const login = await request.post(`${BASE_URL}/api/login`, {
    data: {
      user: "ana",
      password: "lab-2027",
    },
  });

  expect(login.status()).toBe(200);

  const response = await request.get(`${BASE_URL}/api/projects/1/tasks`);

  expect(response.status()).toBe(200);

  const data = await response.json();

  // Somente tarefas raiz e não canceladas.
  const eligibleTasks = data.items.filter(
    task => task.parent === null && task.status !== "cancelled"
  );

  const excludedTasks = data.items.filter(
    task => task.parent !== null || task.status === "cancelled"
  );

  const sum = eligibleTasks.reduce(
    (total, task) => total + task.progress,
    0
  );

  const calculatedProgress = eligibleTasks.length === 0
    ? 0
    : Math.round(sum / eligibleTasks.length);

  const calculatedDone = eligibleTasks.filter(
    task => task.status === "done"
  ).length;

  console.log("\nTAREFAS CONSIDERADAS:");
  console.log(eligibleTasks);

  console.log("\nTAREFAS EXCLUÍDAS:");
  console.log(excludedTasks);

  console.log("\nRESULTADO DO CÁLCULO:");
  console.log("Total esperado:", eligibleTasks.length);
  console.log("Concluídas esperadas:", calculatedDone);
  console.log("Progresso esperado:", calculatedProgress);
  console.log("Resumo informado pela API:", data.summary);

  // Soft assertions: avaliam os três indicadores,
  // mesmo que algum deles apresente divergência.
  expect.soft(data.summary.total).toBe(eligibleTasks.length);
  expect.soft(data.summary.done).toBe(calculatedDone);
  expect.soft(data.summary.progress).toBe(calculatedProgress);
});
