import { expect, test, type Page } from "@playwright/test";

import { expectAccessible } from "./helpers";

// As notificações, com a autorização e o serviço de push simulados (o browser
// dos testes bloqueia-os). A secção só existe com a chave pública no build.

test.skip(!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, "Sem a chave pública, não há secção.");

async function withPush(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(Notification, "permission", { get: () => "granted" });
    Notification.requestPermission = async () => "granted";
    let active = false;
    const subscription = {
      endpoint: "https://fcm.googleapis.com/fcm/send/teste",
      toJSON: () => ({
        endpoint: "https://fcm.googleapis.com/fcm/send/teste",
        keys: { p256dh: "p", auth: "a" },
      }),
      unsubscribe: async () => !(active = false),
    } as unknown as PushSubscription;
    PushManager.prototype.getSubscription = async () => (active ? subscription : null);
    PushManager.prototype.subscribe = async () => ((active = true), subscription);
  });
  const sent: { method: string; body: Record<string, unknown> }[] = [];
  await page.route("**/api/push", async (route) => {
    sent.push({ method: route.request().method(), body: route.request().postDataJSON() });
    await route.fulfill({ json: { ok: true } });
  });
  return sent;
}

test("na página de um concelho das ilhas, as notificações são só para o seu grupo", async ({
  page,
}) => {
  const sent = await withPush(page);
  await page.goto("/acores/corvo");
  const section = page.locator("#notificacoes");
  await expect(section).toContainText("no Grupo Ocidental dos Açores");
  await section.getByRole("button", { name: "Ativar notificações" }).click();
  await expect(section).toContainText(
    "Notificações ativas para os avisos no Grupo Ocidental dos Açores.",
  );
  expect(sent.at(-1)).toMatchObject({
    method: "POST",
    body: { districts: ["acores"], areas: ["AOC"] },
  });
  await section.getByRole("button", { name: "Desativar notificações" }).click();
  await expect(section.getByRole("button", { name: "Ativar notificações" })).toBeVisible();
  expect(sent.at(-1)!.method).toBe("DELETE");
});

test("na página da região, escolhem-se as zonas; no continente não há zonas", async ({ page }) => {
  const sent = await withPush(page);
  await page.goto("/acores/avisos");
  const section = page.locator("#notificacoes");
  const zones = section.getByRole("group", { name: "Zonas" });
  await expect(zones.getByRole("button")).toHaveCount(3);
  await zones.getByRole("button", { name: /Ocidental/ }).click();
  await expectAccessible(page);
  await section.getByRole("button", { name: "Ativar notificações" }).click();
  await expect(section.getByRole("button", { name: "Desativar notificações" })).toBeVisible();
  expect([...(sent.at(-1)!.body.areas as string[])].sort()).toEqual(["ACE", "AOR"]);

  await page.goto("/lisboa/avisos");
  await expect(section.getByRole("button", { name: /ativar notificações/i })).toBeVisible();
  await expect(zones).toHaveCount(0);
});
