
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",

  reporter: [
    ["list"],
    ["junit", {
      outputFile: process.env.JUNIT_OUTPUT_FILE || "reports/round-01/results.xml",
    }],
  ],

  workers: 1,
});
