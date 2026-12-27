
const { test, expect } = require("./helpers/environment");

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4340";

test("QA-10 - Recalculo do cronograma de Orbita", async ({ request }) => {
  // Autenticação
  const login = await request.post(`${BASE_URL}/api/login`, {
    data: {
      user: "ana",
      password: "lab-2027",
    },
  });

  expect(login.status()).toBe(200);

  // Consulta original
  const originalResponse = await request.get(
    `${BASE_URL}/api/projects/4/schedule`
  );

  expect(originalResponse.status()).toBe(200);

  const original = await originalResponse.json();

  const originalTraining = original.activities.find(
    (activity) => activity.id === 3
  );

  const originalMilestone = original.activities.find(
    (activity) => activity.id === 4
  );

  // Valida previsao original
  expect(originalTraining.duration).toBe(6);
  expect(originalTraining.finish).toBe("2027-03-08");
  expect(originalTraining.float).toBe(3);
  expect(originalMilestone.start).toBe("2027-03-15");

  // Consulta simulando treinamento com 9 dias
  const extendedResponse = await request.get(
    `${BASE_URL}/api/projects/4/schedule?activity=3&days=9`
  );

  expect(extendedResponse.status()).toBe(200);

  const extended = await extendedResponse.json();

  const extendedTraining = extended.activities.find(
    (activity) => activity.id === 3
  );

  const extendedMilestone = extended.activities.find(
    (activity) => activity.id === 4
  );

  // Valida o recalculo
  expect(extendedTraining.duration).toBe(9);
  expect(extendedTraining.finish).toBe("2027-03-12");
  expect(extendedTraining.float).toBe(0);
  expect(extendedMilestone.start).toBe("2027-03-15");

  console.log("QA-10: previsoes confirmadas.");
  console.log("Marco original:", originalMilestone.start);
  console.log("Marco simulado:", extendedMilestone.start);
  console.log("Folga original:", originalTraining.float);
  console.log("Folga simulada:", extendedTraining.float);
});
