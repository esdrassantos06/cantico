import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const AXE_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
];

const ADMIN = {
  email: "admin@example.test",
  password: "admin-e2e-password",
};

const MEMBER = {
  email: "membro@example.test",
  password: "member-e2e-password",
  newPassword: "member-e2e-new-password",
};

async function expectNoAxeViolations(page: Page) {
  await page.evaluate(async () => {
    const finite = document.getAnimations().filter((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return timing ? Number.isFinite(Number(timing.iterations)) : false;
    });
    await Promise.allSettled(finite.map((animation) => animation.finished));
  });
  const results = await new AxeBuilder({ page })
    .withTags(AXE_TAGS)
    .analyze();
  expect(
    results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target),
      summaries: violation.nodes.map((node) => node.failureSummary),
    })),
  ).toEqual([]);
}

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
}

test.describe.configure({ mode: "serial" });

test("login acessível e criação, finalização e partilha de evento", async ({
  page,
  request,
}) => {
  await page.goto("/login");
  await expectNoAxeViolations(page);
  await login(page, ADMIN.email, ADMIN.password);

  const eventName = `Culto E2E ${Date.now()}`;
  await page.goto("/eventos/novo");
  await page.getByLabel("Nome do evento").fill(eventName);
  await page.getByLabel("Data").fill("2027-06-15");
  await page.getByLabel("Hora (opcional)").fill("10:00");
  await page.getByRole("button", { name: "Criar evento" }).click();
  await expect(page).toHaveURL(/\/eventos\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: eventName })).toBeVisible();

  await page.getByRole("button", { name: "Finalizar escala" }).click();
  await expect(
    page.getByRole("button", { name: "Guardar como rascunho" }),
  ).toBeVisible();
  await expectNoAxeViolations(page);

  const shareSection = page.getByRole("region", { name: "Link público" });
  await shareSection.getByRole("button", { name: "Criar link público" }).click();
  const shareInput = shareSection.getByLabel("Link público do evento");
  await expect(shareInput).toBeVisible();
  const shareUrl = await shareInput.inputValue();
  expect(shareUrl).toMatch(/\/partilhar\/eventos\/[A-Za-z0-9_-]{43}$/);
  await expect(
    shareSection.getByRole("img", {
      name: `QR code do link público de ${eventName}`,
    }),
  ).toBeVisible();

  const icsResponse = await request.get(`${shareUrl}/calendario.ics`);
  expect(icsResponse.status()).toBe(200);
  expect(icsResponse.headers()["content-type"]).toContain("text/calendar");
  expect(icsResponse.headers()["cache-control"]).toContain("no-store");
  const icsBody = await icsResponse.text();
  expect(icsBody).toContain("BEGIN:VCALENDAR");
  expect(icsBody).toContain("METHOD:PUBLISH");
  expect(icsBody).toContain("UID:evento-");
  expect(icsBody).toContain("DTSTART;TZID=Europe/Lisbon:");
  expect(icsBody).toContain("SEQUENCE:0");

  const headers = await request.get(shareUrl);
  expect(headers.status()).toBe(200);
  expect(headers.headers()["cache-control"]).toContain("no-store");
  expect(headers.headers()["referrer-policy"]).toBe("no-referrer");
  expect(headers.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );

  await page.goto(shareUrl);
  await expect(page.getByRole("heading", { name: eventName })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Adicionar ao calendário" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Imprimir" })).toBeVisible();
  await expectNoAxeViolations(page);
});

test("páginas principais sem violações axe", async ({ page }) => {
  await login(page, ADMIN.email, ADMIN.password);

  await page.goto("/repertorio");
  await expectNoAxeViolations(page);
  await page.goto("/agenda");
  const expandButton = page
    .getByRole("button", { name: /^Ver detalhes de / })
    .first();
  if (await expandButton.count()) {
    await expandButton.click();
    await expect(page.getByRole("link", { name: "Abrir evento" })).toBeVisible();
    await expectNoAxeViolations(page);
  }
  await page.goto("/admin/membros");
  await expectNoAxeViolations(page);
  await page.getByRole("button", { name: "Abrir organização" }).click();
  await expect(
    page.getByRole("button", { name: "Anonimizar Membro E2E" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Anonimizar Membro E2E" })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(
    await page.evaluate(() => document.body.style.overflow),
  ).toBe("hidden");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(
    await page.evaluate(() => document.body.style.overflow),
  ).not.toBe("hidden");
  await page.goto("/admin/auditoria");
  await expectNoAxeViolations(page);
  await page.goto("/offline");
  await expectNoAxeViolations(page);
  await page.goto("/privacidade");
  await expectNoAxeViolations(page);
});

test("recuperação de senha com servidor local de email", async ({
  page,
  request,
}) => {
  await request.delete("http://127.0.0.1:4010/messages");
  await login(page, ADMIN.email, ADMIN.password);
  await page.goto("/admin/membros");
  await page.getByRole("button", { name: "Abrir organização" }).click();
  await page
    .getByRole("button", {
      name: "Enviar recuperação de senha para Membro E2E",
    })
    .click();
  await expect(
    page.getByText("Email de recuperação enviado.").first(),
  ).toBeVisible();

  let resetUrl = "";
  await expect
    .poll(
      async () => {
        const response = await request.get(
          "http://127.0.0.1:4010/messages",
        );
        const messages = (await response.json()) as {
          to: string;
          text: string;
        }[];
        const message = [...messages]
          .reverse()
          .find((item) => item.to === MEMBER.email);
        const match = message?.text.match(
          /http:\/\/127\.0\.0\.1:3100\/api\/auth\/reset-password\/[^\s"<]+/,
        );
        resetUrl = match?.[0] ?? "";
        return resetUrl;
      },
      { timeout: 15_000 },
    )
    .not.toBe("");

  await page.goto(resetUrl);
  await page.getByLabel("Nova senha").fill(MEMBER.newPassword);
  await page.getByLabel("Confirmar senha").fill(MEMBER.newPassword);
  await page.getByRole("button", { name: "Redefinir senha" }).click();
  await expect(page.getByText("Senha redefinida.").first()).toBeVisible();

  await page.context().clearCookies();
  await login(page, MEMBER.email, MEMBER.newPassword);
});

test("PWA offline com IndexedDB, limpeza no logout e caches antigas", async ({
  page,
  context,
}) => {
  await login(page, MEMBER.email, MEMBER.newPassword);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      window.location.reload();
    }
  });
  await page.waitForLoadState("domcontentloaded");
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.waitForFunction(() =>
    Boolean(localStorage.getItem("cantico-offline-user")),
  );


  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await expect(
    page.getByText(/Sem ligação: está em modo de leitura/),
  ).toBeVisible();

  await page.goto("/eventos");
  await expect(
    page.getByRole("heading", { name: "Eventos offline" }),
  ).toBeVisible();
  await expect(page.getByText(/Dados sincronizados em/)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Culto E2E/ }).first(),
  ).toBeVisible();

  await page.goto("/repertorio");
  await expect(
    page.getByRole("heading", { name: "Repertório offline" }),
  ).toBeVisible();
  await expect(
    page.getByText(/Dados sincronizados em/).first(),
  ).toBeVisible();

  await context.setOffline(false);
  await page.evaluate(async () => {
    await caches.open("cantico-cache-antiga");
    const registrations =
      await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations.map((registration) => registration.unregister()),
    );
  });
  await page.goto("/offline");
  await page.waitForFunction(async () => {
    const keys = await caches.keys();
    return keys.some((key) => key.startsWith("cantico-")) &&
      !keys.includes("cantico-cache-antiga");
  });

  await page.goto("/perfil");
  await page.getByRole("button", { name: "Sair", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  const cleared = await page.evaluate(async () => {
    const databases = await indexedDB.databases();
    return {
      user: localStorage.getItem("cantico-offline-user"),
      dbExists: databases.some((database) => database.name === "cantico-offline"),
    };
  });
  expect(cleared).toEqual({ user: null, dbExists: false });
});
