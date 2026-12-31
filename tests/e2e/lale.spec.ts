import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

const ARTIFACTS_DIR = path.resolve(process.cwd(), ".artifacts", "e2e");
const OUTBOX_FILE = path.resolve(
  process.cwd(),
  ".data",
  "e2e-outbox",
  "contact-outbox.jsonl",
);

function saveScreenshotPath(project: string, name: string): string {
  mkdirSync(ARTIFACTS_DIR, { recursive: true });
  return path.join(ARTIFACTS_DIR, `${project}-${name}.png`);
}

async function dismissSplash(page: Page): Promise<void> {
  const splash = page.getByTestId("splash-screen");
  if ((await splash.count()) === 0) {
    return;
  }
  await expect(splash).toBeVisible();
  // Клик может уйти до завершения гидратации — повторяем через toPass.
  await expect(async () => {
    if ((await splash.count()) > 0) {
      await page.getByTestId("splash-skip").click({ timeout: 1500 });
    }
    expect(await splash.count()).toBe(0);
  }).toPass({ timeout: 8000 });
  await expect(splash).toHaveCount(0);
}

async function openHome(page: Page): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await dismissSplash(page);
  // Тренажёр гидрируется из localStorage и переходит из скелетона в обзор.
  await expect(page.getByTestId("trainer-dashboard")).toBeVisible();
}

test("главная: метаданные, JSON-LD, FAQ и отсутствие ошибок в консоли", async ({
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

  for (const section of [
    "#method",
    "#alphabet",
    "#trainer",
    "#grammar",
    "#vocab",
    "#faq",
    "#contact",
  ]) {
    await expect(page.locator(section)).toHaveCount(1);
  }

  // Демо-карточка в Hero тоже озвучена — те же файлы, что у карточки greetings-merhaba.
  const heroWordAudio = page.getByTestId("hero-word-audio");
  const heroExampleAudio = page.getByTestId("hero-example-audio");
  await expect(heroWordAudio).toHaveAttribute(
    "aria-label",
    "Озвучить: слово «merhaba»",
  );
  await expect(heroExampleAudio).toHaveAttribute(
    "data-audio-key",
    "card-example-greetings-merhaba",
  );
  // Карточка Hero плавно «парит», поэтому клик в тесте не ждёт остановки анимации.
  await heroWordAudio.click({ force: true });
  await expect(heroWordAudio).toHaveAttribute("data-audio-state", "playing");
  await heroWordAudio.click({ force: true });
  await expect(heroWordAudio).toHaveAttribute("data-audio-state", "idle");

  // FAQ работает как нативный аккордеон: первый вопрос открыт, второй — нет.
  const faqItems = page.locator("#faq details");
  await expect(faqItems).toHaveCount(9);
  await expect(faqItems.nth(0)).toHaveAttribute("open", "");
  await expect(faqItems.nth(1)).not.toHaveAttribute("open", "");
  await faqItems.nth(1).locator("summary").click();
  await expect(faqItems.nth(1)).toHaveAttribute("open", "");

  // Никакого горизонтального переполнения на 360px и 1440px.
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);

  await page.screenshot({
    path: saveScreenshotPath(project, "home-full"),
    fullPage: true,
  });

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
  await expect(page.getByRole("button", { name: "Включить светлую тему" })).toBeVisible();
  expect(
    await page.evaluate(() => window.localStorage.getItem("lale.theme")),
  ).toBe("dark");

  // Дожидаемся окончания 250-мс перехода цвета фона перед скриншотом.
  await page.waitForTimeout(450);
  await page.screenshot({ path: saveScreenshotPath(project, "home-dark") });

  await page.reload({ waitUntil: "domcontentloaded" });
  await dismissSplash(page);
  await expect(page.getByTestId("trainer-dashboard")).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);

  await page.getByRole("button", { name: "Включить светлую тему" }).click();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  expect(
    await page.evaluate(() => window.localStorage.getItem("lale.theme")),
  ).toBe("light");
});

test("навигация: якорные разделы и мобильное меню", async ({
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
    await expect(mobileMenu.getByRole("link")).toHaveCount(9);
    await expect(
      mobileMenu.getByRole("link", { name: "Азбука" }),
    ).toHaveAttribute("href", "/#alphabet");
    await expect(
      mobileMenu.getByRole("link", { name: "Грамматика" }),
    ).toHaveAttribute("href", "/#grammar");
    await expect(
      mobileMenu.getByRole("link", { name: "Топ-500" }),
    ).toHaveAttribute("href", "/#vocab");
    await expect(
      mobileMenu.getByRole("link", { name: "Тарифы" }),
    ).toHaveAttribute("href", "/pricing");

    await mobileMenu.getByRole("link", { name: "Вопросы" }).click();
    await expect(page).toHaveURL(/#faq$/);
    await expect(page.locator("#mobile-menu")).toHaveCount(0);
    await expect(page.locator("#faq")).toBeInViewport();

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

    await expect(desktopNav.getByRole("link")).toHaveCount(7);
    await expect(
      desktopNav.getByRole("link", { name: "Азбука" }),
    ).toHaveAttribute("href", "/#alphabet");
    await expect(
      desktopNav.getByRole("link", { name: "Грамматика" }),
    ).toHaveAttribute("href", "/#grammar");
    await expect(
      desktopNav.getByRole("link", { name: "Топ-500" }),
    ).toHaveAttribute("href", "/#vocab");
    await expect(
      desktopNav.getByRole("link", { name: "Тарифы" }),
    ).toHaveAttribute("href", "/pricing");

    // На границе xl (1280px) семь пунктов меню видны и не дают скролла.
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(desktopNav).toBeVisible();
    const headerBox = await page.locator("header").boundingBox();
    expect(headerBox?.height ?? 0).toBeLessThanOrEqual(76);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(1);

    // Ниже xl (1024px) десктопное меню скрыто, виден бургер, переполнения нет.
    await page.setViewportSize({ width: 1024, height: 800 });
    await expect(desktopNav).toBeHidden();
    await expect(menuButton).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 1440, height: 900 });

    await desktopNav.getByRole("link", { name: "Грамматика" }).click();
    await expect(page).toHaveURL(/#grammar$/);
    await expect(page.locator("#grammar")).toBeInViewport();

    await desktopNav.getByRole("link", { name: "Азбука" }).click();
    await expect(page).toHaveURL(/#alphabet$/);
    await expect(page.locator("#alphabet")).toBeInViewport();

    await desktopNav.getByRole("link", { name: "Вопросы" }).click();
    await expect(page).toHaveURL(/#faq$/);
    await expect(page.locator("#faq")).toBeInViewport();

    await desktopNav.getByRole("link", { name: "Контакты" }).click();
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.locator("#contact")).toBeInViewport();
  }
});

test("тренажёр: подход из 10 карточек, итоги, сохранение и сброс прогресса", async ({
  page,
}, testInfo) => {
  const project = testInfo.project.name;
  await openHome(page);

  const startButton = page.getByTestId("start-mixed");
  await expect(startButton).toContainText("Тренировать 10 слов");
  await startButton.click();

  const session = page.getByTestId("trainer-session");
  await expect(session).toBeVisible();
  await expect(page.getByTestId("session-progress")).toHaveText("0 / 10");

  // Озвучка слова на лицевой стороне не переворачивает карточку.
  const frontAudio = session.getByTestId("trainer-word-audio");
  await expect(frontAudio).toContainText("Послушать слово");
  await frontAudio.click();
  await expect(frontAudio).toHaveAttribute("data-audio-state", "playing");
  await expect(session).toHaveAttribute("data-revealed", "false");

  // Первые две карточки — «Трудно», остальные восемь — «Знаю».
  for (let index = 0; index < 10; index += 1) {
    await expect(session).toHaveAttribute("data-revealed", "false");
    const cardId = await session.getAttribute("data-card-id");
    expect(cardId).toBeTruthy();

    await page.getByTestId("reveal-card").click();
    await expect(session).toHaveAttribute("data-revealed", "true");

    if (index === 0) {
      // На обороте озвучены и слово, и пример; повторный клик останавливает запись.
      const backWordAudio = session.getByTestId("trainer-word-audio");
      const exampleAudio = session.getByTestId("trainer-example-audio");
      await expect(backWordAudio).toHaveAttribute(
        "data-audio-key",
        `card-word-${cardId}`,
      );
      await expect(exampleAudio).toHaveAttribute(
        "data-audio-key",
        `card-example-${cardId}`,
      );
      await exampleAudio.click();
      await expect(exampleAudio).toHaveAttribute("data-audio-state", "playing");
      await expect(backWordAudio).toHaveAttribute("data-audio-state", "idle");
      await exampleAudio.click();
      await expect(exampleAudio).toHaveAttribute("data-audio-state", "idle");

      // Даём закончиться анимации появления перевода (0.28s) перед скриншотом.
      await page.waitForTimeout(400);
      await page.screenshot({
        path: saveScreenshotPath(project, "session-revealed"),
      });
    }

    const ratingLabel = index < 2 ? "Трудно" : "Знаю";
    await page.getByRole("button", { name: new RegExp(ratingLabel) }).click();

    if (index < 9) {
      await expect(page.getByTestId("session-progress")).toHaveText(
        `${index + 1} / 10`,
      );
    }
  }

  const summary = page.getByTestId("trainer-summary");
  await expect(summary).toBeVisible();
  await expect(summary).toContainText("Подход завершён");
  await expect(summary).toContainText("С первого раза вспомнили 8 из 10");

  const summaryStats = summary.locator(".grid.grid-cols-3 > div");
  await expect(summaryStats.nth(0)).toContainText("8");
  await expect(summaryStats.nth(1)).toContainText("2");
  await expect(summaryStats.nth(2)).toContainText("0");

  await page.screenshot({ path: saveScreenshotPath(project, "summary") });

  await page.getByTestId("back-to-dashboard").click();

  const dashboard = page.getByTestId("trainer-dashboard");
  await expect(dashboard).toBeVisible();
  await expect(dashboard).toContainText("80%");
  await expect(dashboard).toContainText("Цель выполнена");
  await expect(dashboard).toContainText("10 / 10");
  await expect(dashboard).toContainText("Подряд без пропусков");

  const stored = await page.evaluate(() => {
    const raw = window.localStorage.getItem("lale.trainer.v1");
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as {
      progress?: Record<string, { dueAt: number }>;
      activity?: Record<string, { reviews: number; known: number }>;
    };
    const activity = Object.values(parsed.activity ?? {});
    return {
      cards: Object.keys(parsed.progress ?? {}).length,
      reviews: activity.reduce((sum, day) => sum + day.reviews, 0),
      known: activity.reduce((sum, day) => sum + day.known, 0),
    };
  });
  expect(stored).toEqual({ cards: 10, reviews: 10, known: 8 });

  // После перезагрузки прогресс и статистика на месте.
  await page.reload({ waitUntil: "domcontentloaded" });
  await dismissSplash(page);
  await expect(page.getByTestId("trainer-dashboard")).toBeVisible();
  await expect(page.getByTestId("trainer-dashboard")).toContainText("80%");
  await expect(page.getByTestId("start-mixed")).toContainText(
    "Тренировать 10 слов",
  );

  // Сброс прогресса возвращает чистый старт.
  await page.getByRole("button", { name: "Сбросить прогресс" }).click();
  await page.getByTestId("confirm-reset").click();
  await expect(page.getByTestId("trainer-dashboard")).toContainText(
    "Первое слово — уже сегодня",
  );
  await expect(page.getByTestId("trainer-dashboard")).not.toContainText("80%");

  const afterReset = await page.evaluate(() => {
    const raw = window.localStorage.getItem("lale.trainer.v1");
    const parsed = raw
      ? (JSON.parse(raw) as { progress?: Record<string, unknown> })
      : null;
    return Object.keys(parsed?.progress ?? {}).length;
  });
  expect(afterReset).toBe(0);
});

test("тренажёр: новые колоды «Животные» и «Местоимения» запускаются и озвучиваются", async ({
  page,
}, testInfo) => {
  const project = testInfo.project.name;
  await openHome(page);

  const dashboard = page.getByTestId("trainer-dashboard");
  await expect(dashboard).toContainText("7 тем · 84 слов");
  await dashboard.getByRole("heading", { name: "Колоды" }).scrollIntoViewIfNeeded();

  for (const [title, prefix] of [
    ["Животные", "animals-"],
    ["Местоимения", "pronouns-"],
  ] as const) {
    await page
      .getByRole("button", { name: `Тренировать колоду «${title}»` })
      .click();

    const session = page.getByTestId("trainer-session");
    await expect(session).toBeVisible();
    await expect(session).toHaveAttribute("data-revealed", "false");
    await expect(session.getByTestId("session-progress")).toHaveText("0 / 10");

    const cardId = await session.getAttribute("data-card-id");
    expect(cardId).toMatch(new RegExp(`^${prefix}`));

    const wordAudio = session.getByTestId("trainer-word-audio");
    await expect(wordAudio).toHaveAttribute(
      "data-audio-key",
      `card-word-${cardId}`,
    );
    await wordAudio.click();
    await expect(wordAudio).toHaveAttribute("data-audio-state", "playing");
    await expect(session).toHaveAttribute("data-revealed", "false");
    await wordAudio.click();
    await expect(wordAudio).toHaveAttribute("data-audio-state", "idle");

    await session.getByRole("button", { name: "К обзору" }).click();
    await expect(dashboard).toBeVisible();
  }

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  await dashboard.getByRole("heading", { name: "Колоды" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: saveScreenshotPath(project, "trainer-decks-7") });
});

test("частотный словарь: поиск, фильтры, отметки и сохранение прогресса", async ({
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

  const explorer = page.getByTestId("vocab-explorer");
  const search = page.getByTestId("vocab-search");
  const cards = explorer.getByTestId("vocab-card");
  const resultCount = page.getByTestId("vocab-result-count");
  const learnedStat = page.getByTestId("vocab-stat-learned");
  const repeatStat = page.getByTestId("vocab-stat-repeat");
  const freshStat = page.getByTestId("vocab-stat-fresh");
  const percentBadge = page.getByTestId("vocab-learned-percent");
  const cardByTr = (tr: string) =>
    explorer.locator(`[data-testid="vocab-card"][data-tr="${tr}"]`);

  await expect(explorer).toBeVisible();
  await expect(explorer).toHaveAttribute("data-hydrated", "true");
  await expect(page.locator("#vocab")).toHaveCount(1);

  // 1. Стартовое состояние: 500 слов, на странице первые 24 карточки.
  await expect(resultCount).toHaveText("Найдено 500 слов · показано 24");
  await expect(cards).toHaveCount(24);
  await expect(learnedStat).toHaveText("0");
  await expect(repeatStat).toHaveText("0");
  await expect(freshStat).toHaveText("500");
  await expect(percentBadge).toHaveText("0%");
  await expect(page.getByTestId("vocab-search-clear")).toHaveCount(0);

  // 2. UTF-8 и турецкие буквы ğ, ş, ç, ı, ö, ü в карточках и примерах.
  await expect(cardByTr("çok")).toContainText("очень");
  await expect(cardByTr("için")).toContainText("для");
  await expect(cardByTr("yıl")).toContainText("год");
  await expect(cardByTr("yapmak")).toContainText("делать");
  await expect(cardByTr("çok")).toContainText("Bu yemek çok lezzetli.");
  await expect(cardByTr("ben")).toContainText("Я учитель.");
  const vocabText = await page.locator("#vocab").innerText();
  for (const letter of ["ğ", "ş", "ç", "ı", "ö", "ü"]) {
    expect(vocabText, `турецкая буква ${letter}`).toContain(letter);
  }

  // 3. Уровни частотности: Топ-50 с догрузкой, затем Топ-100, Топ-300 и Все 500.
  await page.getByTestId("vocab-level-top50").click();
  await expect(page.getByTestId("vocab-level-top50")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(resultCount).toHaveText("Найдено 50 слов · показано 24");
  await expect(page.getByTestId("vocab-level-coverage")).toContainText(
    "≈ 25,9%",
  );
  await expect(cards).toHaveCount(24);

  const loadMore = page.getByTestId("vocab-load-more");
  await expect(loadMore).toContainText("Показать ещё 24");
  await loadMore.click();
  await expect(cards).toHaveCount(48);
  await expect(resultCount).toHaveText("Найдено 50 слов · показано 48");
  await expect(loadMore).toContainText("Показать ещё 2");
  await loadMore.click();
  await expect(cards).toHaveCount(50);
  await expect(resultCount).toHaveText("Найдено 50 слов");
  await expect(loadMore).toHaveCount(0);

  await page.getByTestId("vocab-level-top100").click();
  await expect(resultCount).toHaveText("Найдено 100 слов · показано 24");
  await page.getByTestId("vocab-level-top300").click();
  await expect(resultCount).toHaveText("Найдено 300 слов · показано 24");
  await page.getByTestId("vocab-level-all").click();
  await expect(resultCount).toHaveText("Найдено 500 слов · показано 24");

  // 4. Категория «Глаголы»: 101 слово, в выдаче только глаголы.
  await page.getByTestId("vocab-category-глагол").click();
  await expect(resultCount).toHaveText("Найдено 101 слово · показано 24");
  await expect(cardByTr("olmak")).toHaveCount(1);
  await expect(cardByTr("olmak")).toContainText("Глагол");
  await expect(cardByTr("ve")).toHaveCount(0);
  await page.getByTestId("vocab-category-all").click();
  await expect(resultCount).toHaveText("Найдено 500 слов · показано 24");

  // 5. Поиск без диакритики: «cok» находит «çok» и «birçok».
  await search.fill("cok");
  await expect(resultCount).toHaveText("Найдено 2 слова");
  await expect(cards).toHaveCount(2);
  await expect(cardByTr("çok")).toBeVisible();
  await expect(cardByTr("birçok")).toBeVisible();
  await expect(page.getByTestId("vocab-search-clear")).toBeVisible();

  // Озвучка слова и примера в карточке словаря: запуск и остановка.
  const cokCard = cardByTr("çok");
  const cokWordAudio = cokCard.getByTestId("vocab-word-audio");
  const cokExampleAudio = cokCard.getByTestId("vocab-example-audio");
  await expect(cokWordAudio).toHaveAttribute(
    "aria-label",
    "Озвучить: слово «çok»",
  );
  await expect(cokWordAudio).toHaveAttribute(
    "data-audio-key",
    /^vocab-word-\d+$/,
  );
  await expect(cokExampleAudio).toHaveAttribute(
    "data-audio-key",
    /^vocab-example-\d+$/,
  );
  await cokExampleAudio.click();
  await expect(cokExampleAudio).toHaveAttribute(
    "data-audio-state",
    "playing",
  );
  await expect(cokWordAudio).toHaveAttribute("data-audio-state", "idle");
  await cokExampleAudio.click();
  await expect(cokExampleAudio).toHaveAttribute("data-audio-state", "idle");

  await page.getByTestId("vocab-search-clear").click();
  await expect(search).toHaveValue("");
  await expect(resultCount).toHaveText("Найдено 500 слов · показано 24");

  // Поиск по русскому переводу.
  await search.fill("вода");
  await expect(resultCount).toHaveText("Найдено 1 слово");
  await expect(cardByTr("su")).toBeVisible();
  await expect(cardByTr("su")).toContainText("вода");

  // Пустое состояние и сброс фильтров.
  await search.fill("zzzz");
  await expect(resultCount).toHaveText("Ничего не найдено");
  await expect(cards).toHaveCount(0);
  const empty = page.getByTestId("vocab-empty");
  await expect(empty).toBeVisible();
  await expect(empty).toContainText("Ничего не нашлось");
  await page.getByTestId("vocab-reset-filters").click();
  await expect(search).toHaveValue("");
  await expect(empty).toHaveCount(0);
  await expect(resultCount).toHaveText("Найдено 500 слов · показано 24");

  // 6. Отметки «Выучено» и «Повторить»: переключение, снятие и смена статуса.
  const veCard = cardByTr("ve");
  const olmakCard = cardByTr("olmak");
  await veCard.getByTestId("vocab-learned").click();
  await expect(veCard).toHaveAttribute("data-status", "learned");
  await expect(veCard.getByTestId("vocab-learned")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(learnedStat).toHaveText("1");
  await expect(freshStat).toHaveText("499");
  await expect(page.getByTestId("vocab-learned-total")).toHaveText("1");
  await expect(percentBadge).toHaveText("0,2%");

  await olmakCard.getByTestId("vocab-repeat").click();
  await expect(olmakCard).toHaveAttribute("data-status", "repeat");
  await expect(olmakCard.getByTestId("vocab-repeat")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(repeatStat).toHaveText("1");
  await expect(freshStat).toHaveText("498");
  await expect(page.getByTestId("vocab-progress-learned")).toBeVisible();
  await expect(page.getByTestId("vocab-progress-repeat")).toBeVisible();

  // Повторный клик снимает отметку.
  await olmakCard.getByTestId("vocab-repeat").click();
  await expect(olmakCard).toHaveAttribute("data-status", "new");
  await expect(repeatStat).toHaveText("0");
  await expect(freshStat).toHaveText("499");
  await expect(page.getByTestId("vocab-progress-repeat")).toHaveCount(0);

  // Клик по другой кнопке меняет статус, а не добавляет второй.
  await olmakCard.getByTestId("vocab-repeat").click();
  await expect(olmakCard).toHaveAttribute("data-status", "repeat");
  await olmakCard.getByTestId("vocab-learned").click();
  await expect(olmakCard).toHaveAttribute("data-status", "learned");
  await expect(olmakCard.getByTestId("vocab-repeat")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(learnedStat).toHaveText("2");
  await expect(repeatStat).toHaveText("0");
  await expect(freshStat).toHaveText("498");
  await olmakCard.getByTestId("vocab-repeat").click();
  await expect(olmakCard).toHaveAttribute("data-status", "repeat");
  await expect(learnedStat).toHaveText("1");
  await expect(repeatStat).toHaveText("1");
  await expect(freshStat).toHaveText("498");

  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = window.localStorage.getItem("lale.vocab.v1");
        return raw ? (JSON.parse(raw) as unknown) : null;
      }),
    )
    .toEqual({
      version: 1,
      status: { "1": "learned", "2": "repeat" },
    });

  // Скриншоты секции: заголовок и сетка карточек с отметками.
  await page.evaluate(() => {
    const section = document.getElementById("vocab");
    if (!section) {
      return;
    }
    window.scrollTo({
      top: section.getBoundingClientRect().top + window.scrollY - 72,
      behavior: "instant",
    });
  });
  await page.waitForTimeout(450);
  await page.screenshot({ path: saveScreenshotPath(project, "vocab") });

  await page.evaluate(() => {
    const grid = document.querySelector('[data-testid="vocab-grid"]');
    if (!grid) {
      return;
    }
    window.scrollTo({
      top: grid.getBoundingClientRect().top + window.scrollY - 88,
      behavior: "instant",
    });
  });
  await page.waitForTimeout(450);
  await page.screenshot({ path: saveScreenshotPath(project, "vocab-cards") });

  // 7. После перезагрузки отметки и счётчики на месте.
  await page.reload({ waitUntil: "domcontentloaded" });
  await dismissSplash(page);
  await expect(page.getByTestId("trainer-dashboard")).toBeVisible();
  const explorerAfter = page.getByTestId("vocab-explorer");
  await expect(explorerAfter).toHaveAttribute("data-hydrated", "true");
  const cardsAfter = explorerAfter.getByTestId("vocab-card");
  const cardAfter = (tr: string) =>
    explorerAfter.locator(`[data-testid="vocab-card"][data-tr="${tr}"]`);

  await expect(page.getByTestId("vocab-stat-learned")).toHaveText("1");
  await expect(page.getByTestId("vocab-stat-repeat")).toHaveText("1");
  await expect(page.getByTestId("vocab-stat-fresh")).toHaveText("498");
  await expect(cardAfter("ve")).toHaveAttribute("data-status", "learned");
  await expect(cardAfter("olmak")).toHaveAttribute("data-status", "repeat");
  await expect(
    cardAfter("olmak").getByTestId("vocab-repeat"),
  ).toHaveAttribute("aria-pressed", "true");

  // 8. Фильтр по статусам.
  const resultAfter = page.getByTestId("vocab-result-count");
  await page.getByTestId("vocab-status-learned").click();
  await expect(resultAfter).toHaveText("Найдено 1 слово");
  await expect(cardsAfter).toHaveCount(1);
  await expect(cardAfter("ve")).toHaveCount(1);
  await expect(cardAfter("olmak")).toHaveCount(0);

  await page.getByTestId("vocab-status-repeat").click();
  await expect(resultAfter).toHaveText("Найдено 1 слово");
  await expect(cardsAfter).toHaveCount(1);
  await expect(cardAfter("olmak")).toHaveCount(1);

  await page.getByTestId("vocab-status-new").click();
  await expect(resultAfter).toHaveText("Найдено 498 слов · показано 24");
  await expect(cardsAfter).toHaveCount(24);
  await expect(cardAfter("ve")).toHaveCount(0);
  await expect(cardAfter("olmak")).toHaveCount(0);

  await expect(page.getByTestId("vocab-reset")).toBeVisible();
  await page.getByTestId("vocab-reset").click();
  await expect(resultAfter).toHaveText("Найдено 500 слов · показано 24");
  await expect(page.getByTestId("vocab-stat-learned")).toHaveText("1");
  await expect(page.getByTestId("vocab-stat-repeat")).toHaveText("1");

  // 9. Снятие отметки убирает слово из фильтра «Выучено»; прогресс не сбрасывается.
  await page.getByTestId("vocab-status-learned").click();
  await expect(cardsAfter).toHaveCount(1);
  await cardAfter("ve").getByTestId("vocab-learned").click();
  await expect(page.getByTestId("vocab-empty")).toBeVisible();
  await expect(page.getByTestId("vocab-stat-learned")).toHaveText("0");
  await expect(page.getByTestId("vocab-stat-repeat")).toHaveText("1");
  await expect(page.getByTestId("vocab-stat-fresh")).toHaveText("499");

  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = window.localStorage.getItem("lale.vocab.v1");
        return raw ? (JSON.parse(raw) as unknown) : null;
      }),
    )
    .toEqual({ version: 1, status: { "2": "repeat" } });

  await page.getByTestId("vocab-reset-filters").click();
  await expect(resultAfter).toHaveText("Найдено 500 слов · показано 24");
  await expect(cardsAfter).toHaveCount(24);
  await expect(cardAfter("ve")).toHaveAttribute("data-status", "new");
  await expect(cardAfter("olmak")).toHaveAttribute("data-status", "repeat");

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  expect(consoleErrors).toEqual([]);
});

test("азбука: 29 букв, переключение, озвучка и отсутствие переполнения", async ({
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

  const section = page.locator("#alphabet");
  await expect(section).toContainText("29 букв");
  await section.scrollIntoViewIfNeeded();

  const tiles = section.locator('[data-testid^="alphabet-tile-"]');
  await expect(tiles).toHaveCount(29);
  for (const id of [
    "c-cedilla",
    "g-breve",
    "i-dotless",
    "i-dotted",
    "o-umlaut",
    "s-cedilla",
    "u-umlaut",
  ]) {
    await expect(page.getByTestId(`alphabet-tile-${id}`)).toHaveCount(1);
  }

  const detail = page.getByTestId("alphabet-detail");
  const detailLetter = page.getByTestId("alphabet-detail-letter");
  const letterAudio = page.getByTestId("alphabet-letter-audio");
  const exampleAudio = page.getByTestId("alphabet-example-audio");

  // Стартовая буква — A.
  await expect(detail).toHaveAttribute("data-letter-id", "a");
  await expect(detailLetter).toHaveText(/^A\s*a$/);
  await expect(detail).toContainText("Буква 1 из 29");
  await expect(detail).toContainText("araba");
  await expect(detail).toContainText("машина");

  // Клик по плитке открывает İ — отдельную букву «и» с точкой.
  const dottedTile = page.getByTestId("alphabet-tile-i-dotted");
  await dottedTile.click();
  await expect(dottedTile).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("alphabet-tile-a")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(detail).toHaveAttribute("data-letter-id", "i-dotted");
  await expect(detailLetter).toHaveText(/^İ\s*i$/);
  await expect(detail).toContainText("Буква 12 из 29");
  await expect(detail).toContainText("iyi");
  await expect(detail).toContainText("хорошо");
  await expect(detail).toBeInViewport();

  // Озвучка буквы и примера: один активный звук, повторный клик останавливает.
  await expect(letterAudio).toHaveAttribute("data-audio-key", "alphabet-letter-i-dotted");
  await expect(exampleAudio).toHaveAttribute("data-audio-key", "alphabet-example-i-dotted");
  await expect(letterAudio).toHaveAttribute(
    "aria-label",
    /^Озвучить: букву İ i/,
  );
  await letterAudio.click();
  await expect(letterAudio).toHaveAttribute("data-audio-state", "playing");
  await expect(exampleAudio).toHaveAttribute("data-audio-state", "idle");
  await exampleAudio.click();
  await expect(exampleAudio).toHaveAttribute("data-audio-state", "playing");
  await expect(letterAudio).toHaveAttribute("data-audio-state", "idle");
  await exampleAudio.click();
  await expect(exampleAudio).toHaveAttribute("data-audio-state", "idle");

  // Переход к соседней букве останавливает звук и меняет пример.
  await letterAudio.click();
  await expect(letterAudio).toHaveAttribute("data-audio-state", "playing");
  await page.getByTestId("alphabet-tile-g-breve").click();
  await expect(detail).toHaveAttribute("data-letter-id", "g-breve");
  await expect(detailLetter).toHaveText(/^Ğ\s*ğ$/);
  await expect(detail).toContainText("Буква 9 из 29");
  await expect(detail).toContainText("yumuşak ge");
  await expect(detail).toContainText("dağ");
  await expect(letterAudio).toHaveAttribute("data-audio-state", "idle");
  await expect(letterAudio).toHaveAttribute("data-audio-key", "alphabet-letter-g-breve");

  // Кнопки «назад/вперёд» ходят по кругу: с Ğ назад — G, вперёд — H.
  await page.getByTestId("alphabet-prev").click();
  await expect(detail).toHaveAttribute("data-letter-id", "g");
  await page.getByTestId("alphabet-next").click();
  await page.getByTestId("alphabet-next").click();
  await expect(detail).toHaveAttribute("data-letter-id", "h");

  // Заметки для новичков объясняют отличия от кириллицы.
  for (const note of [
    "29 букв — без Q, W и X",
    "Две разные пары i / ı",
    "C, Ç, J, Ş и Ğ",
    "Восемь гласных без редукции",
  ]) {
    await expect(section).toContainText(note);
  }

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);

  // Возвращаемся к İ и снимаем скриншот секции от заголовка.
  await page.getByTestId("alphabet-tile-i-dotted").click();
  await expect(detail).toHaveAttribute("data-letter-id", "i-dotted");
  await page.evaluate(() => {
    const element = document.getElementById("alphabet");
    if (!element) {
      return;
    }
    window.scrollTo({
      top: element.getBoundingClientRect().top + window.scrollY - 72,
      behavior: "instant",
    });
  });
  await page.waitForTimeout(350);
  await page.screenshot({ path: saveScreenshotPath(project, "alphabet") });

  expect(consoleErrors).toEqual([]);
});

test("озвучка: понятное уведомление, если MP3 и запасной голос недоступны", async ({
  page,
}) => {
  await page.route("**/audio/tr/vocab/examples/*.mp3", (route) =>
    route.fulfill({
      status: 404,
      contentType: "text/plain",
      body: "not found",
    }),
  );

  await openHome(page);

  const card = page.getByTestId("vocab-card").first();
  const audioButton = card.getByTestId("vocab-example-audio");
  await audioButton.scrollIntoViewIfNeeded();
  await audioButton.click();

  const alert = page.getByTestId("audio-error");
  await expect(alert).toBeVisible();
  await expect(alert).toHaveAttribute("role", "alert");
  await expect(alert).toContainText("Не удалось включить озвучку");
  await expect(audioButton).toHaveAttribute("data-audio-state", "error");

  await alert.getByRole("button", { name: "Закрыть уведомление об озвучке" }).click();
  await expect(alert).toHaveCount(0);

  // После ошибки кнопка остаётся рабочей: попытка повторяется.
  await audioButton.click();
  await expect(alert).toBeVisible();
});

test("форма обратной связи: валидация, отправка и запись в outbox", async ({
  page,
}, testInfo) => {
  const project = testInfo.project.name;
  const email = `anna.${project}@example.com`;
  await openHome(page);

  const form = page.getByTestId("contact-form");
  await form.scrollIntoViewIfNeeded();

  // 1. Пустая форма показывает ошибки по всем полям и ничего не отправляет.
  await page.getByRole("button", { name: "Отправить сообщение" }).click();
  await expect(page.locator("#contact-name-error")).toContainText(
    "Минимум 2 символа",
  );
  await expect(page.locator("#contact-email-error")).toContainText(
    "Проверьте адрес почты",
  );
  await expect(page.locator("#contact-topic-error")).toContainText(
    "Выберите тему сообщения",
  );
  await expect(page.locator("#contact-message-error")).toContainText(
    "минимум 10 символов",
  );
  await expect(page.locator("#contact-consent-error")).toContainText(
    "Нужно согласие",
  );
  await expect(page.getByTestId("contact-success")).toHaveCount(0);
  await expect(page.locator("#contact-name")).toHaveAttribute(
    "aria-invalid",
    "true",
  );

  // 2. Заполняем корректно; ошибки уходят по мере ввода.
  await page.locator("#contact-name").fill("Анна Тестова");
  await expect(page.locator("#contact-name-error")).toHaveCount(0);
  await page.locator("#contact-email").fill(email);
  await page.locator("#contact-topic").selectOption("idea");
  await page
    .locator("#contact-message")
    .fill("Хочу колоду про заказ еды в кафе — добавьте, пожалуйста, самые нужные фразы.");
  await page.locator("#contact-consent").check();
  await expect(page.locator("#contact-consent-error")).toHaveCount(0);

  // Сервер отклоняет отправки быстрее 1,2 секунды после открытия страницы.
  await page.waitForTimeout(1_300);

  await page.getByRole("button", { name: "Отправить сообщение" }).click();

  const success = page.getByTestId("contact-success");
  await expect(success).toBeVisible();
  await expect(success).toContainText("Сообщение у нас!");
  await expect(success).toContainText("Анна Тестова");
  await expect(success).toContainText(email);

  await page.screenshot({ path: saveScreenshotPath(project, "contact-success") });

  // 3. Письмо реально сохранено транспортным слоем (файловый outbox).
  await expect
    .poll(() => {
      try {
        return readFileSync(OUTBOX_FILE, "utf8");
      } catch {
        return "";
      }
    })
    .toContain(email);

  const raw = readFileSync(OUTBOX_FILE, "utf8");
  const entries = raw
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map(
      (line) =>
        JSON.parse(line) as {
          email?: string;
          name?: string;
          topic?: string;
          message?: string;
        },
    );
  const entry = entries.filter((item) => item.email === email).at(-1);
  expect(entry).toMatchObject({
    email,
    name: "Анна Тестова",
    topic: "idea",
  });
  expect(entry?.message).toContain("Хочу колоду про заказ еды");

  // 4. Кнопка «Написать ещё одно» возвращает пустую форму.
  await page.getByRole("button", { name: "Написать ещё одно" }).click();
  await expect(page.getByTestId("contact-form")).toBeVisible();
  await expect(page.locator("#contact-name")).toHaveValue("");
  await expect(page.locator("#contact-name")).toBeFocused();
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
    expect(Number(response.headers()["content-length"] ?? "1")).toBeGreaterThan(0);
  }

  const notFound = await request.get("/no-such-page-lale");
  expect(notFound.status()).toBe(404);
  expect(await notFound.text()).toContain("Ошибка 404");

  // Серверная валидация API обратной связи.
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

test("заставка при входе: иконка, прогресс и показ не меньше 5 секунд", async ({
  page,
}, testInfo) => {
  const project = testInfo.project.name;
  const startedAt = Date.now();
  await page.goto("/", { waitUntil: "domcontentloaded" });

  const splash = page.getByTestId("splash-screen");
  await expect(splash).toBeVisible();
  await expect(splash).toContainText("lale");
  await expect(page.getByTestId("splash-skip")).toBeVisible();

  const progressbar = page.getByRole("progressbar", { name: "Загрузка" });
  await expect(progressbar).toHaveAttribute("aria-valuemin", "0");
  await expect(progressbar).toHaveAttribute("aria-valuemax", "100");

  // Полоса реально идёт вперёд.
  await page.waitForTimeout(1150);
  const midProgress = Number(
    await page.getByTestId("splash-progressbar").getAttribute("aria-valuenow"),
  );
  expect(midProgress).toBeGreaterThan(10);
  expect(midProgress).toBeLessThan(100);

  // Заставка сама помещается в экран без горизонтального скролла.
  const splashOverflow = await splash.evaluate(
    (el) => el.scrollWidth - el.clientWidth,
  );
  expect(splashOverflow).toBeLessThanOrEqual(0);

  await page.screenshot({
    path: saveScreenshotPath(project, "splash"),
    animations: "allow",
  });

  await expect(splash).toHaveCount(0, { timeout: 15_000 });
  const elapsed = Date.now() - startedAt;
  expect(elapsed).toBeGreaterThanOrEqual(5000);

  const completion = await page.evaluate(() => ({
    mode: document.documentElement.dataset.splashCompleted,
    duration: Number(document.documentElement.dataset.splashDurationMs ?? "0"),
    bodyOverflow: document.body.style.overflow,
  }));
  expect(completion.mode).toBe("full");
  expect(completion.duration).toBeGreaterThanOrEqual(5000);
  expect(completion.bodyOverflow).not.toBe("hidden");

  // При prefers-reduced-motion заставка тоже держится не меньше 5 секунд,
  // но без движения: прогресс сразу 100%.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const reducedStartedAt = Date.now();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("splash-screen")).toBeVisible();
  await expect(page.getByTestId("splash-progressbar")).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
  await expect(page.getByTestId("splash-screen")).toHaveCount(0, {
    timeout: 15_000,
  });
  expect(Date.now() - reducedStartedAt).toBeGreaterThanOrEqual(5000);
});

test("грамматика: времена, склонения только на турецком, озвучка и адаптив", async ({
  page,
  request,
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

  const section = page.locator("#grammar");
  await expect(section).toContainText("Времена и склонения");
  await section.scrollIntoViewIfNeeded();

  const verbForm = (verbId: string, tenseId: string, person = 0) =>
    section
      .getByTestId(`grammar-cell-${verbId}-${tenseId}-${person}`)
      .locator('span[lang="tr"]')
      .nth(1);

  // Внутри таблиц времен, падежей существительных и местоимений — ноль кириллицы.
  const tenseLists = section.getByTestId("grammar-tense-forms");
  await expect(tenseLists).toHaveCount(4);
  for (let i = 0; i < 4; i += 1) {
    await expect(tenseLists.nth(i)).not.toContainText(/[А-Яа-яЁё]/);
  }
  await expect(section.getByTestId("grammar-noun-forms")).not.toContainText(
    /[А-Яа-яЁё]/,
  );
  await expect(section.getByTestId("grammar-pronoun-forms")).not.toContainText(
    /[А-Яа-яЁё]/,
  );

  // По умолчанию — yapmak: я сделал, я делаю (сейчас/обычно), я буду делать.
  await expect(verbForm("yapmak", "past")).toHaveText("yaptım");
  await expect(verbForm("yapmak", "present")).toHaveText("yapıyorum");
  await expect(verbForm("yapmak", "future")).toHaveText("yapacağım");
  await expect(verbForm("yapmak", "habitual")).toHaveText("yaparım");
  await expect(verbForm("yapmak", "future", 5)).toHaveText("yapacaklar");
  await expect(section).toContainText("Dün ödevimi yaptım.");
  await expect(section).toContainText("Şimdi çay yapıyorum.");
  await expect(section).toContainText("Yarın pasta yapacağım.");

  // Переключение глаголов с чередованиями согласных и выпадением гласной.
  await section.getByTestId("grammar-verb-gitmek").click();
  await expect(verbForm("gitmek", "past")).toHaveText("gittim");
  await expect(verbForm("gitmek", "present")).toHaveText("gidiyorum");
  await expect(verbForm("gitmek", "future")).toHaveText("gideceğim");
  await expect(verbForm("gitmek", "habitual")).toHaveText("giderim");

  await section.getByTestId("grammar-verb-yemek").click();
  await expect(verbForm("yemek", "past")).toHaveText("yedim");
  await expect(verbForm("yemek", "present")).toHaveText("yiyorum");
  await expect(verbForm("yemek", "future")).toHaveText("yiyeceğim");

  // Падежи: турецкие названия и вопросы, ед. и мн. число.
  await expect(section.getByTestId("grammar-noun-forms")).toContainText(
    "Yalın hâl",
  );
  await expect(section.getByTestId("grammar-noun-forms")).toContainText(
    "kimi? neyi?",
  );
  await expect(section.getByTestId("grammar-noun-forms")).toContainText("Tekil");
  await expect(section.getByTestId("grammar-noun-forms")).toContainText("Çoğul");

  await section.getByTestId("grammar-noun-kitap").click();
  await expect(section.getByTestId("grammar-noun-sg-0")).toHaveText("kitap");
  await expect(section.getByTestId("grammar-noun-sg-1")).toHaveText("kitabı");
  await expect(section.getByTestId("grammar-noun-sg-2")).toHaveText("kitaba");
  await expect(section.getByTestId("grammar-noun-sg-3")).toHaveText("kitapta");
  await expect(section.getByTestId("grammar-noun-sg-4")).toHaveText("kitaptan");
  await expect(section.getByTestId("grammar-noun-pl-0")).toHaveText("kitaplar");
  await expect(section.getByTestId("grammar-noun-pl-1")).toHaveText("kitapları");

  await section.getByTestId("grammar-noun-cocuk").click();
  await expect(section.getByTestId("grammar-noun-sg-1")).toHaveText("çocuğu");
  await expect(section.getByTestId("grammar-noun-sg-2")).toHaveText("çocuğa");

  await section.getByTestId("grammar-noun-araba").click();
  await expect(section.getByTestId("grammar-noun-sg-1")).toHaveText("arabayı");

  await section.getByTestId("grammar-noun-su").click();
  await expect(section.getByTestId("grammar-noun-sg-1")).toHaveText("suyu");

  // Местоимения: bana, onu, bunu, şunu.
  await expect(section.getByTestId("grammar-pronoun-form-2")).toHaveText("bana");
  await section.getByTestId("grammar-pronoun-o").click();
  await expect(section.getByTestId("grammar-pronoun-form-1")).toHaveText("onu");
  await expect(section.getByTestId("grammar-pronoun-form-2")).toHaveText("ona");
  await section.getByTestId("grammar-pronoun-bu").click();
  await expect(section.getByTestId("grammar-pronoun-form-1")).toHaveText("bunu");
  await section.getByTestId("grammar-pronoun-su").click();
  await expect(section.getByTestId("grammar-pronoun-form-1")).toHaveText("şunu");
  await expect(section.getByTestId("grammar-pronoun-form-2")).toHaveText("şuna");

  // Возвращаем kitap и bu, чтобы на экране были именно их кнопки озвучки.
  await section.getByTestId("grammar-noun-kitap").click();
  await section.getByTestId("grammar-pronoun-bu").click();

  // Озвучка каждой категории: форма глагола, пример, вопрос падежа, падеж, местоимение.
  const buttonsToPlay = [
    page.locator('[data-audio-key="grammar-yemek-present-0"]'),
    page.locator('[data-audio-key="grammar-example-yapmak-past"]'),
    section
      .getByTestId("grammar-noun-forms")
      .locator('[data-audio-key="grammar-case-question-1"]'),
    page.locator('[data-audio-key="grammar-kitap-singular-1"]'),
    page.locator('[data-audio-key="grammar-pronoun-bu-1"]'),
  ];
  for (const button of buttonsToPlay) {
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await expect(button).toHaveAttribute("data-audio-state", "playing");
  }
  const lastButton = buttonsToPlay[buttonsToPlay.length - 1]!;
  await lastButton.click();
  await expect(lastButton).toHaveAttribute("data-audio-state", "idle");

  // Сами MP3 реально отдаются сервером.
  for (const mp3 of [
    "/audio/tr/grammar/forms/yapmak-past-0.mp3",
    "/audio/tr/grammar/forms/kitap-singular-1.mp3",
    "/audio/tr/grammar/forms/pronoun-ben-2.mp3",
    "/audio/tr/grammar/examples/yapmak-future.mp3",
  ]) {
    const response = await request.get(mp3);
    expect(response.status(), mp3).toBe(200);
    expect(response.headers()["content-type"]).toContain("audio");
  }

  // Нет горизонтального переполнения на мобильном (360), планшете (768) и 1024/1440.
  const widths = project === "mobile" ? [360, 390] : [768, 1024, 1440];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 850 });
    await section.scrollIntoViewIfNeeded();
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow, `overflow at ${width}px`).toBeLessThanOrEqual(1);
  }

  await page.screenshot({
    path: saveScreenshotPath(project, "grammar-viewport"),
  });
  expect(consoleErrors).toEqual([]);
});
