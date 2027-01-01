import { mkdirSync } from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

const ARTIFACTS_DIR = path.resolve(process.cwd(), ".artifacts", "e2e");

function saveScreenshotPath(project: string, name: string): string {
  mkdirSync(ARTIFACTS_DIR, { recursive: true });
  return path.join(ARTIFACTS_DIR, `${project}-${name}.png`);
}

async function waitForSplashEnd(page: Page): Promise<void> {
  const splash = page.getByTestId("splash-screen");
  if ((await splash.count()) === 0) {
    return;
  }
  await expect(splash).toHaveCount(0, { timeout: 10_000 });
}

async function openHome(page: Page): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await waitForSplashEnd(page);
  await expect(page.getByTestId("landing-hero")).toBeVisible();
}

function expectNoHorizontalOverflow(page: Page): Promise<void> {
  return page
    .evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    )
    .then((overflow) => {
      expect(overflow).toBeLessThanOrEqual(1);
    });
}

test("главная: только hero, метаданные, JSON-LD, блокировка прокрутки и отсутствие ошибок", async ({
  page,
}, testInfo) => {
  const project = testInfo.project.name;
  const consoleErrors: string[] = [];

  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    consoleErrors.push(`pageerror: ${error.message}`);
  });

  await openHome(page);

  await expect(page).toHaveTitle(/Lale — турецкий по карточкам/);
  await expect(page.locator("h1")).toContainText(
    "Турецкий, который остаётся",
  );
  await expect(page.locator("h1")).toContainText("в голове");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /84 карточки/,
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /^https?:\/\/.+\/?$/,
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /\/og\.png$/,
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary_large_image",
  );

  const jsonLd = await page
    .locator('script[type="application/ld+json"]')
    .first()
    .textContent();
  const parsed = JSON.parse(jsonLd ?? "[]") as Array<{
    "@type"?: string;
    featureList?: string[];
  }>;
  expect(parsed.map((item) => item["@type"])).toEqual([
    "WebApplication",
    "FAQPage",
  ]);
  expect(parsed[0]?.featureList).toEqual(
    expect.arrayContaining([
      expect.stringContaining("Азбука"),
      expect.stringContaining("Озвучка"),
      expect.stringContaining("«Животные»"),
      expect.stringContaining("«Местоимения»"),
      expect.stringContaining("Грамматика"),
    ]),
  );

  // На лендинге для гостя нет ничего, кроме hero: ни секций, ни футера.
  for (const section of [
    "#method",
    "#alphabet",
    "#trainer",
    "#grammar",
    "#vocab",
    "#faq",
    "#contact",
  ]) {
    await expect(page.locator(section)).toHaveCount(0);
  }
  await expect(page.locator("footer")).toHaveCount(0);
  await expect(page.locator("main section")).toHaveCount(1);
  await expect(page.getByTestId("landing-hero")).toContainText(
    "Начать 2 месяца бесплатно",
  );
  await expect(
    page.getByRole("link", { name: /Начать 2 месяца бесплатно/ }),
  ).toHaveAttribute("href", "/register");
  await expect(page.getByRole("link", { name: "Тарифы" }).first()).toHaveAttribute(
    "href",
    "/pricing",
  );

  // Прокрутка вниз заблокирована, пока гость не нажмёт кнопку старта.
  await expect(page.locator("html")).toHaveAttribute(
    "data-landing-locked",
    "true",
  );
  await page.mouse.wheel(0, 800);
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    ),
  ).toBeLessThanOrEqual(1);

  // Демо-карточка в Hero тоже озвучена — те же файлы, что у карточки greetings-merhaba.
  const heroWordAudio = page.getByTestId("hero-word-audio");
  const heroExampleAudio = page.getByTestId("hero-example-audio");
  if (project === "mobile") {
    // На узком экране декоративная карточка скрыта, чтобы hero помещался в один экран.
    await expect(heroWordAudio).toBeHidden();
  } else {
    await expect(heroWordAudio).toHaveAttribute(
      "aria-label",
      "Озвучить: слово «merhaba»",
    );
    await expect(heroExampleAudio).toHaveAttribute(
      "data-audio-key",
      "card-example-greetings-merhaba",
    );
    await heroWordAudio.click({ force: true });
    await expect(heroWordAudio).toHaveAttribute("data-audio-state", "playing");
    await heroWordAudio.click({ force: true });
    await expect(heroWordAudio).toHaveAttribute("data-audio-state", "idle");
  }

  await expectNoHorizontalOverflow(page);

  await page.screenshot({
    path: saveScreenshotPath(project, "home-full"),
    fullPage: true,
  });

  // Кнопка старта открывает регистрацию.
  await page.getByRole("link", { name: /Начать 2 месяца бесплатно/ }).click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(page.getByTestId("auth-form")).toBeVisible();
  await expect(page.getByTestId("auth-form")).toHaveAttribute(
    "data-mode",
    "register",
  );

  expect(consoleErrors).toEqual([]);
});

test("тема переключается и сохраняется после перезагрузки", async ({
  page,
}, testInfo) => {
  const project = testInfo.project.name;
  await openHome(page);

  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/);

  await page.getByRole("button", { name: "Включить тёмную тему" }).click();
  await expect(html).toHaveClass(/\bdark\b/);
  await expect(
    page.getByRole("button", { name: "Включить светлую тему" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => window.localStorage.getItem("lale.theme")),
  ).toBe("dark");

  // Дожидаемся окончания 250-мс перехода цвета фона перед скриншотом.
  await page.waitForTimeout(450);
  await page.screenshot({ path: saveScreenshotPath(project, "home-dark") });

  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForSplashEnd(page);
  await expect(html).toHaveClass(/\bdark\b/);
  await expect(page.getByTestId("landing-hero")).toBeVisible();

  await page.getByRole("button", { name: "Включить светлую тему" }).click();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  expect(
    await page.evaluate(() => window.localStorage.getItem("lale.theme")),
  ).toBe("light");
});

test("навигация: меню ведёт на рабочие публичные страницы и адаптируется", async ({
  page,
}, testInfo) => {
  await openHome(page);

  const desktopNav = page.getByRole("navigation", {
    name: "Основная навигация",
  });
  const menuButton = page.getByRole("button", { name: "Открыть меню" });

  if (testInfo.project.name === "mobile") {
    await expect(desktopNav).toBeHidden();
    await expect(menuButton).toBeVisible();

    await menuButton.click();
    await expect(
      page.getByRole("button", { name: "Закрыть меню" }),
    ).toHaveAttribute("aria-expanded", "true");

    const mobileMenu = page.locator("#mobile-menu");
    await expect(mobileMenu).toBeVisible();
    // Тарифы + Войти + Начать бесплатно — только живые ссылки, без мёртвых якорей.
    await expect(mobileMenu.getByRole("link")).toHaveCount(3);
    await expect(
      mobileMenu.getByRole("link", { name: "Тарифы" }),
    ).toHaveAttribute("href", "/pricing");
    await expect(
      mobileMenu.getByRole("link", { name: "Войти" }),
    ).toHaveAttribute("href", "/login");
    await expect(
      mobileMenu.getByRole("link", { name: "Начать бесплатно" }),
    ).toHaveAttribute("href", "/register");

    await mobileMenu.getByRole("link", { name: "Тарифы" }).click();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page.getByTestId("pricing-card")).toBeVisible();

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await waitForSplashEnd(page);
    await menuButton.click();
    await expect(page.locator("#mobile-menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#mobile-menu")).toHaveCount(0);

    await menuButton.click();
    await page
      .locator("#mobile-menu")
      .getByRole("link", { name: "Начать бесплатно" })
      .click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByTestId("auth-form")).toBeVisible();
    await expect(page.getByTestId("auth-form")).toHaveAttribute(
      "data-mode",
      "register",
    );
  } else {
    await expect(desktopNav).toBeVisible();
    await expect(menuButton).toBeHidden();
    await expect(desktopNav.getByRole("link")).toHaveCount(1);
    await expect(
      desktopNav.getByRole("link", { name: "Тарифы" }),
    ).toHaveAttribute("href", "/pricing");

    // На границе xl (1280px) меню видно и не даёт скролла.
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(desktopNav).toBeVisible();
    const headerBox = await page.locator("header").boundingBox();
    expect(headerBox?.height ?? 0).toBeLessThanOrEqual(76);
    await expectNoHorizontalOverflow(page);

    // Ниже xl (1024px) десктопное меню скрыто, виден бургер, переполнения нет.
    await page.setViewportSize({ width: 1024, height: 800 });
    await expect(desktopNav).toBeHidden();
    await expect(menuButton).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(desktopNav).toBeVisible();

    await desktopNav.getByRole("link", { name: "Тарифы" }).click();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page.getByTestId("pricing-card")).toBeVisible();
    await expect(page.getByTestId("pricing-card")).toContainText("79 000");
  }
});

test("заставка при входе: 3D-тюльпаны, прогресс внизу, 3 секунды, без кнопки «Пропустить»", async ({
  page,
}, testInfo) => {
  const project = testInfo.project.name;
  const startedAt = Date.now();
  await page.goto("/", { waitUntil: "domcontentloaded" });

  const splash = page.getByTestId("splash-screen");
  await expect(splash).toBeVisible();
  await expect(splash).toContainText("lale");
  await expect(page.getByTestId("splash-tulips")).toBeVisible();
  await expect(page.getByTestId("splash-skip")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Пропустить/ })).toHaveCount(0);

  const progressbar = page.getByRole("progressbar", { name: "Загрузка" });
  await expect(progressbar).toHaveAttribute("aria-valuemin", "0");
  await expect(progressbar).toHaveAttribute("aria-valuemax", "100");

  // Полоса загрузки действительно идёт вперёд.
  await page.waitForTimeout(1000);
  const midProgress = Number(
    await page
      .getByTestId("splash-progressbar")
      .getAttribute("aria-valuenow"),
  );
  expect(midProgress).toBeGreaterThan(10);
  expect(midProgress).toBeLessThan(100);

  // Заставка помещается в экран без горизонтального скролла.
  const splashOverflow = await splash.evaluate(
    (el) => el.scrollWidth - el.clientWidth,
  );
  expect(splashOverflow).toBeLessThanOrEqual(0);

  // Загрузка расположена внизу экрана.
  const loadingBox = await page.getByTestId("splash-loading").boundingBox();
  const viewport = page.viewportSize();
  expect(loadingBox).not.toBeNull();
  expect(viewport).not.toBeNull();
  if (loadingBox && viewport) {
    expect(loadingBox.y + loadingBox.height).toBeGreaterThan(
      viewport.height - 110,
    );
  }

  await page.screenshot({
    path: saveScreenshotPath(project, "splash"),
    animations: "allow",
  });

  await expect(splash).toHaveCount(0, { timeout: 15_000 });
  const elapsed = Date.now() - startedAt;
  // 3 секунды показа + 350 мс плавного исчезновения (плюс запас на загрузку).
  expect(elapsed).toBeGreaterThanOrEqual(3000);
  expect(elapsed).toBeLessThan(6000);

  const state = await page.evaluate(() => ({
    mode: document.documentElement.dataset.splashCompleted,
    duration: Number(document.documentElement.dataset.splashDurationMs ?? "0"),
  }));
  expect(state.mode).toBe("full");
  expect(state.duration).toBeGreaterThanOrEqual(3000);
  expect(state.duration).toBeLessThan(4500);

  // Прокрутка тела страницы восстановлена после заставки (лендинг блокирует её сам).
  await expect(page.locator("html")).toHaveAttribute(
    "data-landing-locked",
    "true",
  );

  // При prefers-reduced-motion заставка статична, но всё равно ждёт 3 секунды.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const reducedStartedAt = Date.now();
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("splash-screen")).toBeVisible();
  await expect(page.getByTestId("splash-progressbar")).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
  await expect(page.getByTestId("splash-screen")).toHaveCount(0, {
    timeout: 15_000,
  });
  expect(Date.now() - reducedStartedAt).toBeGreaterThanOrEqual(3000);
});

test("сервисные эндпоинты: health, robots, sitemap, manifest, иконки, 404 и API", async ({
  request,
}) => {
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  await expect(health.json()).resolves.toMatchObject({
    status: "ok",
    service: "lale",
  });
  expect(health.headers()["cache-control"]).toContain("no-store");

  const home = await request.get("/");
  expect(home.status()).toBe(200);
  const homeHeaders = home.headers();
  expect(homeHeaders["content-security-policy"]).toContain(
    "default-src 'self'",
  );
  expect(homeHeaders["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  expect(homeHeaders["x-content-type-options"]).toBe("nosniff");
  expect(homeHeaders["x-frame-options"]).toBe("DENY");
  expect(homeHeaders["referrer-policy"]).toBe(
    "strict-origin-when-cross-origin",
  );
  expect(homeHeaders["permissions-policy"]).toContain("camera=()");
  expect(homeHeaders["x-powered-by"]).toBeUndefined();
  const html = await home.text();
  expect(html).toContain('lang="ru"');
  expect(html).toContain("application/ld+json");
  // В серверном HTML гостевого лендинга нет секций обучения и футера.
  expect(html).not.toContain('id="trainer"');
  expect(html).not.toContain('id="vocab"');
  expect(html).toContain("splash-screen");

  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  const robotsText = await robots.text();
  expect(robotsText.toLowerCase()).toContain("user-agent: *");
  expect(robotsText).toContain("Disallow: /api/");
  expect(robotsText).toContain("Disallow: /app/");
  expect(robotsText).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const sitemapText = await sitemap.text();
  expect(sitemapText).toContain("<urlset");
  expect(sitemapText).toMatch(/<loc>https?:\/\/.+\/<\/loc>/);
  expect(sitemapText).toContain("/pricing</loc>");
  expect(sitemapText).toContain("/register</loc>");
  expect(sitemapText).not.toContain("/app</loc>");

  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.status()).toBe(200);
  await expect(manifest.json()).resolves.toMatchObject({
    short_name: "Lale",
    display: "standalone",
    start_url: "/",
  });

  for (const asset of [
    "/icon.svg",
    "/icon-192.png",
    "/icon-512.png",
    "/apple-icon.png",
    "/og.png",
  ]) {
    const response = await request.get(asset);
    expect(response.status(), asset).toBe(200);
    expect(
      Number(response.headers()["content-length"] ?? "1"),
    ).toBeGreaterThan(0);
  }

  const notFound = await request.get("/no-such-page-lale");
  expect(notFound.status()).toBe(404);
  expect(await notFound.text()).toContain("Ошибка 404");

  // Серверная валидация API обратной связи (сама форма убрана с лендинга).
  const invalid = await request.post("/api/contact", {
    data: { name: "А", email: "не-почта", message: "Коротко" },
  });
  expect(invalid.status()).toBe(422);
  await expect(invalid.json()).resolves.toMatchObject({
    ok: false,
    code: "VALIDATION_ERROR",
  });

  const tooFast = await request.post("/api/contact", {
    headers: { "x-forwarded-for": "203.0.113.77" },
    data: {
      name: "Тестовый Пользователь",
      email: "tester@example.com",
      topic: "other",
      message: "Проверка защиты от слишком быстрой отправки формы.",
      consent: true,
      website: "",
      startedAt: Date.now(),
    },
  });
  expect(tooFast.status()).toBe(400);
  await expect(tooFast.json()).resolves.toMatchObject({
    ok: false,
    code: "TOO_FAST",
  });
});
