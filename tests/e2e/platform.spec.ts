import { randomUUID } from "node:crypto";

import { expect, test, type Page } from "@playwright/test";

interface ProgressPayload {
  ok: boolean;
  xp: number;
  awardedXp?: number;
  progress: {
    trainer: { progress: Record<string, unknown> };
    vocab: { status: Record<string, string> };
    grammar: { completed: Record<string, number> };
  };
}

interface MePayload {
  ok: boolean;
  user: null | {
    id: string;
    email: string;
    name: string;
    xp: number;
    trialEndsAt: number;
    createdAt: number;
  };
  access: null | {
    status: "trialing" | "active" | "expired";
    hasAccess: boolean;
    daysLeft: number;
    endsAt: number;
  };
}

interface RegisteredAccount {
  name: string;
  email: string;
  password: string;
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

function xpBadge(page: Page, isMobile: boolean) {
  return page.getByTestId(isMobile ? "mobile-xp" : "sidebar-xp");
}

async function readProgress(page: Page): Promise<ProgressPayload> {
  const response = await page.request.get("/api/progress");
  expect(response.status()).toBe(200);
  return (await response.json()) as ProgressPayload;
}

async function readMe(page: Page): Promise<MePayload> {
  const response = await page.request.get("/api/auth/me");
  expect(response.status()).toBe(200);
  return (await response.json()) as MePayload;
}

async function clickCabinetNav(
  page: Page,
  testId: string,
  isMobile: boolean,
): Promise<void> {
  if (isMobile) {
    await page.getByTestId("platform-menu-button").click();
    const drawer = page.getByTestId("platform-drawer");
    await expect(drawer).toBeVisible();
    await drawer.getByTestId(testId).click();
    await expect(page.getByTestId("platform-drawer")).toHaveCount(0);
    return;
  }
  await page.locator("aside").getByTestId(testId).click();
}

async function loginThroughUi(
  page: Page,
  account: RegisteredAccount,
  expectedPathPattern: RegExp = /\/app/,
): Promise<void> {
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("auth-form")).toHaveAttribute(
    "data-mode",
    "login",
  );
  await page.getByTestId("auth-email").fill(account.email);
  await page.getByTestId("auth-password").fill(account.password);
  await page.getByTestId("auth-submit").click();
  await page.waitForURL(expectedPathPattern, { timeout: 30_000 });
}

function waitForProgressSync(page: Page) {
  return page.waitForResponse(
    (response) =>
      response.url().includes("/api/progress") &&
      response.request().method() === "POST",
    { timeout: 25_000 },
  );
}

test.describe.serial("Платформа Lale: аккаунты, серверный XP, разделы и подписка", () => {
  let account: RegisteredAccount | null = null;
  let earnedXpBeforeBilling = 0;

  test("тарифы, защита кабинета, регистрация и все разделы сайдбара", async ({
    page,
    request,
  }, testInfo) => {
    const isMobile = testInfo.project.name === "mobile";
    const project = testInfo.project.name;

    // Публичная страница тарифов доступна без входа.
    await page.goto("/pricing", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("pricing-card")).toBeVisible();
    await expect(page.getByTestId("pricing-price")).toContainText("79 000");
    await expect(page.getByTestId("pricing-card")).toContainText(/2 месяца/);
    await expect(page.getByTestId("pricing-register-cta")).toHaveAttribute(
      "href",
      "/register",
    );
    await expectNoHorizontalOverflow(page);

    // Платёжные webhook'и и checkout защищены и подключены.
    const paymeRes = await request.post("/api/payments/payme", {
      data: {
        jsonrpc: "2.0",
        id: 1,
        method: "CheckPerformTransaction",
        params: { amount: 7_900_000, account: { order_id: "missing" } },
      },
    });
    expect(paymeRes.status()).toBe(503);
    const paymeBody = (await paymeRes.json()) as {
      jsonrpc?: string;
      error?: { code?: number };
    };
    expect(paymeBody.jsonrpc).toBe("2.0");
    expect(paymeBody.error?.code).toBe(-32400);

    const clickRes = await request.post("/api/payments/click", {
      data: { click_trans_id: "1", action: "0" },
    });
    expect(clickRes.status()).toBe(503);

    const checkoutAnon = await request.post("/api/payments/checkout", {
      data: { provider: "payme" },
    });
    expect([401, 403]).toContain(checkoutAnon.status());

    // Неавторизованный пользователь не попадает в /app.
    await page.goto("/app", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?/);
    expect(new URL(page.url()).searchParams.get("next")).toBe("/app");

    await page.goto("/app/trainer", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?/);

    // Регистрация через UI с безопасным next-путём на конкретный раздел.
    const name = `Ученик ${project === "mobile" ? "Моб" : "Деск"}`;
    const email = `e2e-${project}-${Date.now()}-${randomUUID().slice(0, 8)}@example.com`;
    const password = "Parol12345";

    await page.goto(
      `/register?next=${encodeURIComponent("/app/trainer")}`,
      { waitUntil: "domcontentloaded" },
    );
    await expect(page.getByTestId("auth-form")).toHaveAttribute(
      "data-mode",
      "register",
    );
    await expect(page.locator("#main")).toContainText(
      /60 дней бесплатно|2 месяца/,
    );
    await page.getByTestId("auth-name").fill(name);
    await page.getByTestId("auth-email").fill(email);
    await page.getByTestId("auth-password").fill(password);

    const registerResponse = page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/register") &&
        res.request().method() === "POST",
      { timeout: 20_000 },
    );
    await page.getByTestId("auth-submit").click();
    const regRes = await registerResponse;
    expect(regRes.status()).toBe(201);

    await page.waitForURL("**/app/trainer", { timeout: 30_000 });
    await expect(page.getByTestId("trainer-page")).toBeVisible();
    await expect(page.getByTestId("trainer-dashboard")).toBeVisible();

    account = { name, email, password };

    // Сервер выставил 60 дней бесплатного периода с даты регистрации.
    const me = await readMe(page);
    expect(me.user?.email).toBe(email);
    expect(me.user?.name).toBe(name);
    expect(me.access?.status).toBe("trialing");
    expect(me.access?.hasAccess).toBe(true);
    expect(me.access?.daysLeft).toBeGreaterThanOrEqual(59);
    if (me.user) {
      expect(me.user.trialEndsAt - me.user.createdAt).toBe(
        60 * 24 * 60 * 60 * 1000,
      );
    }

    const initialProgress = await readProgress(page);
    expect(initialProgress.xp).toBe(me.user?.xp ?? 0);
    await expect(xpBadge(page, isMobile)).toHaveText(
      `${initialProgress.xp} XP`,
    );

    // Гостевой localStorage не должен использоваться в режиме аккаунта.
    const guestKeys = await page.evaluate(() => ({
      trainer: window.localStorage.getItem("lale.trainer.v1"),
      vocab: window.localStorage.getItem("lale.vocab.v1"),
    }));
    expect(guestKeys.trainer).toBeNull();
    expect(guestKeys.vocab).toBeNull();
    await expectNoHorizontalOverflow(page);

    // Ходим по разделам кабинета через навигацию (SPA-переходы, не page.goto).
    await clickCabinetNav(page, "nav-overview", isMobile);
    await expect(page).toHaveURL(/\/app$/);
    await expect(page.getByTestId("dashboard-page")).toBeVisible();
    await expect(page.getByTestId("dashboard-access-card")).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await clickCabinetNav(page, "nav-words", isMobile);
    await expect(page).toHaveURL(/\/app\/words$/);
    await expect(page.getByTestId("words-page")).toBeVisible();
    await expect(page.getByTestId("words-learned-summary")).toBeVisible();
    const firstDeckToggle = page.getByTestId(/^deck-toggle-/).first();
    await firstDeckToggle.click();
    await expect(firstDeckToggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByTestId(/^deck-list-/).first()).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await clickCabinetNav(page, "nav-trainer", isMobile);
    await expect(page).toHaveURL(/\/app\/trainer$/);
    await expect(page.getByTestId("trainer-dashboard")).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await clickCabinetNav(page, "nav-vocab", isMobile);
    await expect(page).toHaveURL(/\/app\/vocab$/);
    await expect(page.getByTestId("vocab-page")).toBeVisible();
    await expect(page.getByTestId("vocab-explorer")).toHaveAttribute(
      "data-hydrated",
      "true",
    );
    await expect(page.getByTestId("vocab-stat-fresh")).toHaveText("5000");
    await page.getByTestId("vocab-search").fill("içermek");
    await expect(page.getByTestId("vocab-card")).toHaveCount(1);
    const extraVocabCard = page.getByTestId("vocab-card").first();
    await expect(extraVocabCard).toHaveAttribute("data-word-id", "501");
    await expect(extraVocabCard.getByTestId("vocab-example")).toHaveCount(0);
    await expect(extraVocabCard.getByTestId("vocab-word-audio")).toBeVisible();
    await page.getByTestId("vocab-search").fill("");
    await expect(page.getByTestId("vocab-card")).toHaveCount(24);
    await expectNoHorizontalOverflow(page);

    await clickCabinetNav(page, "nav-grammar", isMobile);
    await expect(page).toHaveURL(/\/app\/grammar$/);
    await expect(page.getByTestId("grammar-page")).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // Подпункт «Времена глаголов» в дереве грамматики.
    if (isMobile) {
      await page.getByTestId("platform-menu-button").click();
      const drawer = page.getByTestId("platform-drawer");
      await expect(drawer).toBeVisible();
      await drawer
        .getByRole("link", { name: "Времена глаголов", exact: true })
        .click();
      await expect(page.getByTestId("platform-drawer")).toHaveCount(0);
    } else {
      await page
        .locator("aside")
        .getByRole("link", { name: "Времена глаголов", exact: true })
        .click();
    }
    await expect(page).toHaveURL(/\/app\/grammar\/verbs$/);
    await expect(page.getByTestId("grammar-topic-page-verbs")).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await clickCabinetNav(page, "nav-alphabet", isMobile);
    await expect(page).toHaveURL(/\/app\/alphabet$/);
    await expect(page.getByTestId("alphabet-page")).toBeVisible();
    await expect(page.getByTestId("alphabet-explorer")).toBeVisible();
    await expect(page.getByTestId(/^alphabet-tile-/)).toHaveCount(29);
    await expectNoHorizontalOverflow(page);

    await clickCabinetNav(page, "nav-billing", isMobile);
    await expect(page).toHaveURL(/\/app\/billing$/);
    await expect(page.getByTestId("billing-page")).toBeVisible();
    await expect(page.getByTestId("billing-status")).toHaveAttribute(
      "data-status",
      "trialing",
    );
    await expectNoHorizontalOverflow(page);

    await clickCabinetNav(page, "nav-profile", isMobile);
    await expect(page).toHaveURL(/\/app\/profile$/);
    await expect(page.getByTestId("profile-page")).toBeVisible();
    await expect(page.getByTestId("profile-email")).toHaveText(email);
    await expectNoHorizontalOverflow(page);

    // Несуществующая тема грамматики отдаёт 404.
    const notFoundRes = await page.goto("/app/grammar/unknown-topic", {
      waitUntil: "domcontentloaded",
    });
    expect(notFoundRes?.status()).toBe(404);
    await expect(page.locator("#main")).toContainText("Ошибка 404");
  });

  test("XP за тренажёр, словарь и грамматику пишется на сервер и переживает перезагрузку", async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name === "mobile";
    expect(account, "первый тест должен зарегистрировать аккаунт").not.toBeNull();
    if (!account) return;

    // Неверный пароль отклоняется, правильный — впускает в кабинет.
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByTestId("auth-email").fill(account.email);
    await page.getByTestId("auth-password").fill("WrongPass999");
    await page.getByTestId("auth-submit").click();
    await expect(page.getByTestId("auth-error")).toBeVisible();
    await expect(page.getByTestId("auth-error")).toContainText(
      "Неверный e-mail или пароль",
    );
    await expect(page).toHaveURL(/\/login/);

    await page.getByTestId("auth-password").fill(account.password);
    await page.getByTestId("auth-submit").click();
    await page.waitForURL("**/app", { timeout: 30_000 });
    await expect(page.getByTestId("dashboard-page")).toBeVisible();

    // 1) Тренажёр: оценка «Знаю» новой карточки = 6 XP + 15 XP за первое изучение.
    await page.goto("/app/trainer", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("trainer-dashboard")).toBeVisible();

    const xpBeforeTrainer = (await readProgress(page)).xp;
    const syncAfterRating = waitForProgressSync(page);
    await page.getByTestId("start-mixed").click();
    await expect(page.getByTestId("trainer-session")).toBeVisible();
    await page.getByTestId("reveal-card").click();
    await page.getByRole("button", { name: /Знаю/ }).click();

    const ratingSyncRes = await syncAfterRating;
    expect(ratingSyncRes.status()).toBe(200);
    const ratingSyncBody = (await ratingSyncRes.json()) as ProgressPayload;
    expect(ratingSyncBody.awardedXp).toBe(21);
    expect(ratingSyncBody.xp).toBe(xpBeforeTrainer + 21);

    await expect(xpBadge(page, isMobile)).toHaveText(
      `${ratingSyncBody.xp} XP`,
    );
    expect(
      await page.evaluate(() =>
        window.localStorage.getItem("lale.trainer.v1"),
      ),
    ).toBeNull();

    // После полной перезагрузки прогресс и XP приходят с сервера.
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("trainer-dashboard")).toBeVisible();
    const progressAfterReload = await readProgress(page);
    expect(progressAfterReload.xp).toBe(ratingSyncBody.xp);
    expect(
      Object.keys(progressAfterReload.progress.trainer.progress).length,
    ).toBeGreaterThanOrEqual(1);
    await expect(xpBadge(page, isMobile)).toHaveText(
      `${ratingSyncBody.xp} XP`,
    );

    // 2) Словарь 500: «Выучено» даёт +10 XP один раз, снятие снимает отметку без потери XP.
    await page.goto("/app/vocab", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("vocab-explorer")).toHaveAttribute(
      "data-hydrated",
      "true",
    );

    const firstCard = page.getByTestId("vocab-card").first();
    await expect(firstCard).toHaveAttribute("data-status", "new");
    const trWord = await firstCard.getAttribute("data-tr");
    expect(trWord).toBeTruthy();

    const syncVocabLearn = waitForProgressSync(page);
    await firstCard.getByTestId("vocab-learned").click();
    const vocabLearnRes = await syncVocabLearn;
    expect(vocabLearnRes.status()).toBe(200);
    const vocabLearnBody = (await vocabLearnRes.json()) as ProgressPayload;
    expect(vocabLearnBody.awardedXp).toBe(10);
    expect(vocabLearnBody.xp).toBe(ratingSyncBody.xp + 10);

    await expect(
      page.getByTestId("vocab-card").first(),
    ).toHaveAttribute("data-status", "learned");
    await expect(
      page.getByTestId("vocab-card").first().getByTestId("vocab-learned"),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(xpBadge(page, isMobile)).toHaveText(
      `${vocabLearnBody.xp} XP`,
    );

    // Повторный клик снимает отметку «Выучено» на сервере, но XP остаётся.
    const syncVocabUnlearn = waitForProgressSync(page);
    await page.getByTestId("vocab-card").first().getByTestId("vocab-learned").click();
    const vocabUnlearnRes = await syncVocabUnlearn;
    expect(vocabUnlearnRes.status()).toBe(200);
    const vocabUnlearnBody = (await vocabUnlearnRes.json()) as ProgressPayload;
    expect(vocabUnlearnBody.awardedXp).toBe(0);
    expect(vocabUnlearnBody.xp).toBe(vocabLearnBody.xp);

    await expect(
      page.getByTestId("vocab-card").first(),
    ).toHaveAttribute("data-status", "new");
    const serverProgressAfterUnlearn = await readProgress(page);
    expect(Object.keys(serverProgressAfterUnlearn.progress.vocab.status)).toEqual(
      [],
    );
    expect(
      await page.evaluate(() =>
        window.localStorage.getItem("lale.vocab.v1"),
      ),
    ).toBeNull();

    // 3) Грамматика: «Тема изучена» даёт +25 XP и сохраняется после перезагрузки.
    await page.goto("/app/grammar/verbs", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("grammar-topic-page-verbs")).toBeVisible();
    await expect(page.getByTestId("grammar-status-verbs")).toHaveAttribute(
      "data-completed",
      "false",
    );

    const syncGrammar = waitForProgressSync(page);
    await page.getByTestId("grammar-complete-verbs").click();
    const grammarRes = await syncGrammar;
    expect(grammarRes.status()).toBe(200);
    const grammarBody = (await grammarRes.json()) as ProgressPayload;
    expect(grammarBody.awardedXp).toBe(25);
    expect(grammarBody.xp).toBe(vocabLearnBody.xp + 25);

    await expect(page.getByTestId("grammar-status-verbs")).toHaveAttribute(
      "data-completed",
      "true",
    );
    await expect(xpBadge(page, isMobile)).toHaveText(
      `${grammarBody.xp} XP`,
    );

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("grammar-status-verbs")).toHaveAttribute(
      "data-completed",
      "true",
      { timeout: 15_000 },
    );
    const finalProgress = await readProgress(page);
    expect(finalProgress.xp).toBe(grammarBody.xp);
    expect(
      finalProgress.progress.grammar.completed["verbs"],
    ).toBeGreaterThan(0);

    await expectNoHorizontalOverflow(page);
    earnedXpBeforeBilling = grammarBody.xp;
  });

  test("профиль, выход и повторный вход, биллинг и сохранение XP в новой сессии", async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name === "mobile";
    expect(account).not.toBeNull();
    if (!account) return;

    await loginThroughUi(page, account);
    await expect(page.getByTestId("dashboard-page")).toBeVisible();

    // Профиль: смена имени отражается в карточке профиля и сайдбаре.
    await page.goto("/app/profile", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("profile-page")).toBeVisible();
    const newName = `${account.name} Плюс`;
    await page.getByTestId("profile-name-input").fill(newName);
    await page.getByTestId("profile-name-submit").click();
    await expect(page.getByTestId("profile-name-success")).toBeVisible();
    await expect(page.getByTestId("profile-display-name")).toHaveText(newName);
    if (isMobile) {
      await page.getByTestId("platform-menu-button").click();
      const drawer = page.getByTestId("platform-drawer");
      await expect(drawer.getByTestId("sidebar-user-name")).toHaveText(newName);
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("platform-drawer")).toHaveCount(0);
    } else {
      await expect(
        page.locator("aside").getByTestId("sidebar-user-name"),
      ).toHaveText(newName);
    }

    // Биллинг: Payme без ключей честно показывает ошибку, тестовый режим активирует подписку.
    await page.goto("/app/billing", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("billing-page")).toBeVisible();
    await expect(page.getByTestId("billing-status")).toHaveAttribute(
      "data-status",
      "trialing",
    );

    const checkoutAttempt = page.waitForResponse(
      (res) =>
        res.url().includes("/api/payments/checkout") &&
        res.request().method() === "POST",
      { timeout: 20_000 },
    );
    await page.getByTestId("billing-payme-button").click();
    const checkoutRes = await checkoutAttempt;
    expect(checkoutRes.status()).toBe(503);
    await expect(page.getByTestId("billing-error")).toBeVisible();
    await expect(page).toHaveURL(/\/app\/billing$/);
    await expect(page.getByTestId("billing-status")).toHaveAttribute(
      "data-status",
      "trialing",
    );

    // Тестовая кнопка видна только при PAYMENTS_TEST_MODE=1 и отсутствии ключей Payme.
    await expect(page.getByTestId("billing-test-activate")).toBeVisible();
    const testActivate = page.waitForResponse(
      (res) =>
        res.url().includes("/api/payments/test-activate") &&
        res.request().method() === "POST",
      { timeout: 20_000 },
    );
    await page.getByTestId("billing-test-activate").click();
    const activateRes = await testActivate;
    expect(activateRes.status()).toBe(200);

    await expect(page.getByTestId("billing-success")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByTestId("billing-status")).toHaveAttribute(
      "data-status",
      "active",
      { timeout: 15_000 },
    );
    await expect(page.getByTestId("billing-history")).toContainText("79 000");
    await expectNoHorizontalOverflow(page);

    // Подписка переживает перезагрузку страницы (хранится на сервере).
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("billing-status")).toHaveAttribute(
      "data-status",
      "active",
      { timeout: 15_000 },
    );

    // Logout из кабинета очищает сессию на сервере.
    if (isMobile) {
      await page.getByTestId("platform-menu-button").click();
      const drawer = page.getByTestId("platform-drawer");
      await expect(drawer).toBeVisible();
      await drawer.getByTestId("logout-button").click();
    } else {
      await page.locator("aside").getByTestId("logout-button").click();
    }
    await page.waitForURL(/\/login/, { timeout: 25_000 });

    const meAfterLogout = await readMe(page);
    expect(meAfterLogout.user).toBeNull();

    await page.goto("/app", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?/);

    // Повторный вход возвращает тот же аккаунт, серверный XP, имя и прогресс.
    await loginThroughUi(page, account);
    await expect(page.getByTestId("dashboard-page")).toBeVisible();

    const progressAfterRelogin = await readProgress(page);
    expect(progressAfterRelogin.xp).toBeGreaterThanOrEqual(earnedXpBeforeBilling);
    expect(
      Object.keys(progressAfterRelogin.progress.trainer.progress).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      progressAfterRelogin.progress.grammar.completed["verbs"],
    ).toBeGreaterThan(0);

    const meAfterRelogin = await readMe(page);
    expect(meAfterRelogin.user?.name).toBe(newName);
    expect(meAfterRelogin.access?.status).toBe("active");

    await page.goto("/app/profile", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("profile-display-name")).toHaveText(newName);

    // С аккаунтом корень сайта сразу ведёт в обучение, но заставка всё равно показывается.
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/app$/);
    const appSplash = page.getByTestId("splash-screen");
    await expect(appSplash).toBeVisible();
    await expect(page.getByTestId("splash-tulips")).toBeVisible();
    await expect(page.getByTestId("splash-skip")).toHaveCount(0);
    await expect(appSplash).toHaveCount(0, { timeout: 10_000 });
    await expect(page.getByTestId("dashboard-page")).toBeVisible();

    // Публичные страницы остаются доступны и не обрастают сайдбаром кабинета.
    await page.goto("/pricing", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("pricing-card")).toBeVisible();
    await expect(page.getByTestId("platform-menu-button")).toHaveCount(0);
    await expect(page.locator("aside")).toHaveCount(0);
  });
});
