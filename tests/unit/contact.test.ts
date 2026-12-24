import { describe, expect, it } from "vitest";

import {
  CONTACT_LIMITS,
  CONTACT_TOPICS,
  getContactTopicLabel,
  validateContactInput,
} from "@/lib/contact";

function validPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: "Анна",
    email: "anna@example.com",
    topic: "idea",
    message: "Хочу колоду про рынок и торг — добавьте, пожалуйста.",
    consent: true,
    website: "",
    startedAt: 1_700_000_000_000,
    ...overrides,
  };
}

describe("validateContactInput", () => {
  it("принимает корректные данные и нормализует пробелы", () => {
    const result = validateContactInput(
      validPayload({ name: "  Анна  ", email: " anna@example.com " }),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.name).toBe("Анна");
      expect(result.data.email).toBe("anna@example.com");
      expect(result.data.topic).toBe("idea");
      expect(result.data.consent).toBe(true);
    }
  });

  it("возвращает ошибку формы для не-объекта", () => {
    const result = validateContactInput(null);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.form).toBeTruthy();
    }
  });

  it("требует имя от 2 до 80 символов", () => {
    const tooShort = validateContactInput(validPayload({ name: "Я" }));
    const tooLong = validateContactInput(
      validPayload({ name: "а".repeat(CONTACT_LIMITS.nameMax + 1) }),
    );

    expect(tooShort.ok).toBe(false);
    expect(tooLong.ok).toBe(false);
    if (!tooShort.ok) {
      expect(tooShort.errors.name).toMatch(/2 символа/);
    }
  });

  it("проверяет формат и длину почты", () => {
    for (const email of ["", "anna", "anna@example", "anna @example.com", "anna@example.c"]) {
      const result = validateContactInput(validPayload({ email }));
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.email).toBeTruthy();
      }
    }

    const tooLong = validateContactInput(
      validPayload({ email: `${"a".repeat(250)}@ex.com` }),
    );
    expect(tooLong.ok).toBe(false);
  });

  it("принимает только темы из списка", () => {
    const invalid = validateContactInput(validPayload({ topic: "spam" }));
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.errors.topic).toBeTruthy();
    }

    for (const topic of CONTACT_TOPICS) {
      expect(validateContactInput(validPayload({ topic: topic.value })).ok).toBe(
        true,
      );
    }
  });

  it("требует сообщение от 10 до 2000 символов", () => {
    const short = validateContactInput(validPayload({ message: "Привет" }));
    const long = validateContactInput(
      validPayload({ message: "а".repeat(CONTACT_LIMITS.messageMax + 1) }),
    );

    expect(short.ok).toBe(false);
    expect(long.ok).toBe(false);
    if (!short.ok) {
      expect(short.errors.message).toMatch(/10 символов/);
    }
    if (!long.ok) {
      expect(long.errors.message).toMatch(/2000 символов/);
    }
  });

  it("требует явное согласие и сохраняет honeypot для проверки на сервере", () => {
    const noConsent = validateContactInput(validPayload({ consent: "yes" }));
    expect(noConsent.ok).toBe(false);
    if (!noConsent.ok) {
      expect(noConsent.errors.consent).toBeTruthy();
    }

    const withHoneypot = validateContactInput(validPayload({ website: "spam" }));
    expect(withHoneypot.ok).toBe(true);
    if (withHoneypot.ok) {
      expect(withHoneypot.data.website).toBe("spam");
    }
  });

  it("собирает ошибки по всем полям сразу", () => {
    const result = validateContactInput({});

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual([
        "consent",
        "email",
        "message",
        "name",
        "topic",
      ]);
    }
  });

  it("подставляет 0, если startedAt не число", () => {
    const result = validateContactInput(validPayload({ startedAt: "now" }));

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.startedAt).toBe(0);
    }
  });
});

describe("getContactTopicLabel", () => {
  it("возвращает человекочитаемые названия тем", () => {
    expect(getContactTopicLabel("trainer")).toBe("Вопрос по тренажёру");
    expect(getContactTopicLabel("content")).toBe("Опечатка или перевод");
    expect(getContactTopicLabel("idea")).toBe("Идея или сотрудничество");
    expect(getContactTopicLabel("other")).toBe("Другое");
  });
});
