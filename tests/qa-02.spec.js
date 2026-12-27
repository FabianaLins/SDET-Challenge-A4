
const { test, expect } = require("./helpers/environment");

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4344";

test("QA-02 - Persistência da movimentação de tarefa", async ({ page }) => {
  let patchResponse;

  page.on("response", async response => {
    if (
      response.url().includes("/api/projects/1/tasks/3") &&
      response.request().method() === "PATCH"
    ) {
      patchResponse = {
        status: response.status(),
        body: await response.json()
      };
    }
  });

  await page.goto(BASE_URL);

  await page.getByPlaceholder("Seu usuário").fill("ana");
  await page.getByPlaceholder("Sua senha").fill("lab-2027");
  await page.getByRole("button", { name: "Entrar" }).click();

  const card = page.locator('[data-task="3"]');
  const target = page.locator('[data-column="doing"]');

  await card.waitFor();

  const sourceBox = await card.boundingBox();
  const targetBox = await target.boundingBox();

  await page.mouse.move(
    sourceBox.x + sourceBox.width / 2,
    sourceBox.y + sourceBox.height / 2
  );
  await page.mouse.down();

  await page.mouse.move(
    sourceBox.x + sourceBox.width / 2 + 10,
    sourceBox.y + sourceBox.height / 2 + 10,
    { steps: 5 }
  );

  await page.mouse.move(
    targetBox.x + targetBox.width / 2,
    targetBox.y + 150,
    { steps: 30 }
  );

  await page.mouse.up();
  await page.waitForTimeout(1000);

  console.log("\nRESPOSTA DO PATCH:");
  console.log(patchResponse);

  const immediate = await page.evaluate(async () => {
    const response = await fetch("/api/projects/1/tasks");
    const data = await response.json();
    return data.items.find(task => task.id === 3);
  });

  console.log("\nGET IMEDIATO:");
  console.log(immediate);

  await page.reload();
  await page.waitForTimeout(1000);

  const afterReload = await page.evaluate(async () => {
    const response = await fetch("/api/projects/1/tasks");
    const data = await response.json();
    return data.items.find(task => task.id === 3);
  });

  console.log("\nGET APÓS RELOAD:");
  console.log(afterReload);

  expect(patchResponse, "A interface deveria enviar um PATCH").not.toBeUndefined();
  expect(patchResponse.status).toBe(200);
  expect(patchResponse.body.status).toBe("doing");

  expect(immediate.status).toBe("doing");
  expect(afterReload.status).toBe("doing");
});
