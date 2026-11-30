import { defineConfig, devices } from "@playwright/test";

/**
 * Testes end-to-end sobre o build de produção (npm run build antes).
 * Verificam que as páginas principais abrem, funcionam em telemóvel
 * e passam a auditoria de acessibilidade WCAG 2.2 AA (axe).
 */
// Outra porta (E2E_PORT) para correr duas cópias do repositório ao mesmo tempo.
const port = Number(process.env.E2E_PORT ?? 3100);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  // As páginas com cenas WebGL (em software, sem GPU) demoram mais a ficar prontas.
  expect: { timeout: 10_000 },
  // Cada browser desenha WebGL no CPU: com muitos ao mesmo tempo, os testes atrasam-se.
  workers: process.env.CI ? undefined : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    locale: "pt-PT",
    timezoneId: "Europe/Lisbon",
  },
  projects: [
    { name: "computador", use: { ...devices["Desktop Chrome"] } },
    { name: "telemóvel", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run start -- -p ${port}`,
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
