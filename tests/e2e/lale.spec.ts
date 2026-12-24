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

async function openHome(page: Page): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" });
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
    /60 карточек/,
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
  const parsed = JSON.parse(jsonLd ?? "[]") as Array<{ "@type"?: string }>;
  expect(parsed.map((item) => item["@type"])).toEqual([
    "WebApplication",
    "FAQPage",
  ]);

  for (const section of ["#method", "#trainer", "#vocab", "#faq", "#contact"]) {
    await expect(page.locator(section)).toHaveCount(1);
  }

  // FAQ работает как нативный аккордеон: первый вопрос открыт, второй — нет.
  const faqItems = page.locator("#faq details");
  await expect(faqItems).toHaveCount(6);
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
    await expect(mobileMenu.getByRole("link")).toHaveCount(6);
    await expect(
      mobileMenu.getByRole("link", { name: "Топ-500" }),
    ).toHaveAttribute("href", "/#vocab");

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
      .getByRole("link", { name: "Начать тренировку" })
      .click();
    await expect(page).toHaveURL(/#trainer$/);
    await expect(page.locator("#mobile-menu")).toHaveCount(0);
  } else {
    await expect(desktopNav).toBeVisible();
    await expect(menuButton).toBeHidden();

    await expect(desktopNav.getByRole("link")).toHaveCount(5);
    await expect(
      desktopNav.getByRole("link", { name: "Топ-500" }),
    ).toHaveAttribute("href", "/#vocab");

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

  // Первые две карточки — «Трудно», остальные восемь — «Знаю».
  for (let index = 0; index < 10; index += 1) {
    await expect(session).toHaveAttribute("data-revealed", "false");
    const cardId = await session.getAttribute("data-card-id");
    expect(cardId).toBeTruthy();

    await page.getByTestId("reveal-card").click();
    await expect(session).toHaveAttribute("data-revealed", "true");

    if (index === 0) {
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
  expect(robotsText).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const sitemapText = await sitemap.text();
  expect(sitemapText).toContain("<urlset");
  expect(sitemapText).toMatch(/<loc>https?:\/\/.+\/<\/loc>/);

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
