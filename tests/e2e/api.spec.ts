import { expect, test } from "@playwright/test";

// As APIs, os feeds RSS e os cabeçalhos de segurança.

test("API de estado responde com o formato esperado", async ({ request }) => {
  const response = await request.get("/api/state");
  expect(response.ok()).toBe(true);
  const state = await response.json();
  expect(state).toMatchObject({ headline: expect.any(String), districts: expect.any(Object) });
  expect(Object.keys(state.districts)).toHaveLength(20);
});

test("API de fontes só aceita fontes conhecidas", async ({ request }) => {
  expect((await request.get("/api/sources/ipma-warnings")).ok()).toBe(true);
  for (const id of ["nope", "constructor", "__proto__"]) {
    expect((await request.get(`/api/sources/${id}`)).status()).toBe(404);
  }
});

test("feeds RSS dos avisos, incêndios e sismos, do país e de um distrito", async ({
  page,
  request,
}) => {
  for (const path of [
    "/avisos/rss",
    "/en/lisboa/avisos/rss",
    "/incendios/rss",
    "/sismos/rss",
    "/en/porto/sismos/rss",
    "/faro/incendios/rss",
  ]) {
    const response = await request.get(path);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("application/rss+xml");
    const xml = await response.text();
    expect(xml.startsWith("<?xml")).toBe(true);
    expect(xml).toContain("<channel>");
    expect(xml.trimEnd().endsWith("</rss>")).toBe(true);
  }
  expect((await request.get("/nada/avisos/rss")).status()).toBe(404);
  await page.goto("/lisboa/avisos");
  await expect(page.locator(`link[rel="alternate"][type="application/rss+xml"]`)).toHaveAttribute(
    "href",
    /\/lisboa\/avisos\/rss$/,
  );
  await expect(page.getByRole("link", { name: "Subscrever estes avisos por RSS" })).toBeVisible();
});

test("o tick só responde com o segredo", async ({ request }) => {
  expect((await request.get("/api/cron/tick")).status()).toBe(401);
  const wrong = { headers: { authorization: "Bearer errado" } };
  expect((await request.get("/api/cron/tick", wrong)).status()).toBe(401);
});

test("HSTS com subdomínios e preload", async ({ request }) => {
  const response = await request.get("/");
  expect(response.headers()["strict-transport-security"]).toBe(
    "max-age=63072000; includeSubDomains; preload",
  );
});
