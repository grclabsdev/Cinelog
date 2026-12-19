import { defineConfig, devices } from "@playwright/test";

/**
 * E2E das partes que rodam sem credenciais (páginas públicas, proteção de rotas, PWA, headers).
 * shortcut: fluxos logados (biblioteca, Clube, admin) precisam de banco + Google; cobrir com um banco Neon
 * de teste e um usuário semeado quando houver ambiente de preview.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: "http://localhost:3100", channel: "chrome", locale: "pt-BR" }, // Chrome instalado: sem baixar navegadores
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: { command: "pnpm exec next start -p 3100", url: "http://localhost:3100", reuseExistingServer: true, timeout: 60_000 },
});
