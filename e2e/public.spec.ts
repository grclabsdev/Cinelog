import { expect, test } from "@playwright/test";

test("início leva à solicitação de acesso", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("diário");
  await page.getByRole("link", { name: "Solicitar acesso" }).click();
  await expect(page).toHaveURL(/\/solicitar-acesso$/);
});

test("solicitação valida o e-mail no cliente", async ({ page }) => {
  await page.goto("/solicitar-acesso");
  await expect(page.getByRole("list", { name: "Etapas do acesso" }).locator("[aria-current=step]")).toContainText("Pedir acesso");
  await page.getByLabel("Seu e-mail Google").fill("nao-e-email");
  await page.getByRole("button", { name: "Solicitar acesso" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "e-mail" })).toBeVisible();
});

test("login sem acesso explica a situação em vez de mostrar o código do erro", async ({ page }) => {
  for (const [error, title] of [
    ["access_pending", "Seu pedido está em análise"],
    ["access_expired", "Seu código venceu"],
    ["access_not_granted", "Esta conta ainda não tem acesso"],
    ["access_denied", "Não foi possível entrar"],
  ]) {
    await page.goto(`/acesso?error=${error}`);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  }
});

test("áreas privadas exigem login", async ({ page }) => {
  for (const path of ["/app", "/app/biblioteca", "/admin"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/entrar$/);
  }
});

test("convite volta ao convite depois do login, e só caminhos de convite", async ({ page }) => {
  const token = "a".repeat(43);
  await page.goto(`/app/clube/convite/${token}`);
  await expect(page).toHaveURL(new RegExp(`/entrar\\?next=%2Fapp%2Fclube%2Fconvite%2F${token}$`));
});

test("pular para o conteúdo é o primeiro foco", async ({ page, isMobile }) => {
  test.skip(isMobile, "teclado");
  await page.goto("/entrar");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Pular para o conteúdo" });
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page).toHaveURL(/#conteudo$/);
});

test("404 em português", async ({ page }) => {
  const res = await page.goto("/nao-existe");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
});

test("sem rolagem horizontal nas páginas públicas", async ({ page }) => {
  for (const path of ["/", "/solicitar-acesso", "/entrar", "/acesso?error=access_pending", "/creditos"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("PWA: manifesto, ícones e service worker", async ({ page, request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ display: "standalone", start_url: "/app", lang: "pt-BR" });
  for (const icon of manifest.icons) expect((await request.get(icon.src)).status(), icon.src).toBe(200);

  await page.goto("/");
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(scope).toBe("http://localhost:3100/");
});

test("headers de segurança e health check sem detalhes", async ({ request }) => {
  const res = await request.get("/");
  const h = res.headers();
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-powered-by"]).toBeUndefined();

  const health = await request.get("/api/health");
  expect([200, 503]).toContain(health.status());
  expect(Object.keys(await health.json())).toEqual(["ok"]);
});

test("login de teste não existe no build de produção", async ({ page, request }) => {
  await page.goto("/entrar");
  await expect(page.getByRole("button", { name: "Entrar com Google" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Entrar como/ })).toHaveCount(0);
  const res = await request.post("/api/auth/dev/sign-in", { data: { user: "admin" }, headers: { origin: "http://localhost:3100" } });
  expect(res.ok()).toBe(false);
  expect(res.headers()["set-cookie"]).toBeUndefined();
});
