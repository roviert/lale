"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
} from "@/components/ui/Icons";
import { cn } from "@/lib/cn";
import {
  CONTACT_LIMITS,
  CONTACT_TOPICS,
  validateContactInput,
  type ContactFieldErrors,
} from "@/lib/contact";

interface FormValues {
  name: string;
  email: string;
  topic: string;
  message: string;
  consent: boolean;
}

type TextField = "name" | "email" | "topic" | "message";
type SubmitStatus = "idle" | "submitting" | "success" | "error";

interface ContactApiResponse {
  ok?: boolean;
  delivery?: string;
  code?: string;
  message?: string;
  errors?: ContactFieldErrors;
}

const EMPTY_VALUES: FormValues = {
  name: "",
  email: "",
  topic: "",
  message: "",
  consent: false,
};

const FIELD_ORDER: ReadonlyArray<keyof FormValues> = [
  "name",
  "email",
  "topic",
  "message",
  "consent",
];

const PUBLIC_CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null;

export function ContactForm() {
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<ContactFieldErrors>({});
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{
    name: string;
    email: string;
  } | null>(null);

  const formRef = useRef<HTMLFormElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const startedAtRef = useRef<number>(0);
  const shouldFocusNameRef = useRef(false);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  useEffect(() => {
    if (status === "success") {
      successHeadingRef.current?.focus();
    }
  }, [status]);

  useEffect(() => {
    if (status === "idle" && shouldFocusNameRef.current) {
      shouldFocusNameRef.current = false;
      nameInputRef.current?.focus();
    }
  }, [status]);

  function clearFieldError(field: keyof FormValues): void {
    setErrors((previous) => {
      if (previous[field] === undefined) {
        return previous;
      }

      const next = { ...previous };
      delete next[field];
      delete next.form;
      return next;
    });
  }

  function leaveServerErrorState(): void {
    if (status === "error") {
      setStatus("idle");
      setServerMessage(null);
    }
  }

  function handleTextChange(field: TextField, value: string): void {
    setValues((previous) => ({ ...previous, [field]: value }));
    clearFieldError(field);
    leaveServerErrorState();
  }

  function handleConsentChange(checked: boolean): void {
    setValues((previous) => ({ ...previous, consent: checked }));
    clearFieldError("consent");
    leaveServerErrorState();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (status === "submitting") {
      return;
    }

    const payload = {
      ...values,
      website: honeypotRef.current?.value ?? "",
      startedAt: startedAtRef.current || Date.now(),
    };
    const validation = validateContactInput(payload);

    if (!validation.ok) {
      setErrors(validation.errors);
      setServerMessage(null);
      if (status === "error") {
        setStatus("idle");
      }

      const firstInvalidField = FIELD_ORDER.find(
        (field) => validation.errors[field] !== undefined,
      );

      if (firstInvalidField) {
        const element = formRef.current?.elements.namedItem(firstInvalidField);

        if (element instanceof HTMLElement) {
          element.focus();
        }
      }
      return;
    }

    setErrors({});
    setServerMessage(null);
    setStatus("submitting");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      let result: ContactApiResponse | null = null;

      try {
        result = (await response.json()) as ContactApiResponse;
      } catch {
        result = null;
      }

      if (!response.ok || result?.ok !== true) {
        if (result?.errors) {
          setErrors(result.errors);
        }

        setServerMessage(
          result?.message ??
            "Не удалось отправить сообщение. Попробуйте ещё раз чуть позже.",
        );
        setStatus("error");
        return;
      }

      setSubmitted({
        name: values.name.trim(),
        email: values.email.trim(),
      });
      setValues(EMPTY_VALUES);
      setErrors({});
      setStatus("success");
    } catch {
      setStatus("error");
      setServerMessage(
        "Нет связи с сервером. Проверьте подключение к интернету и попробуйте ещё раз.",
      );
    }
  }

  function handleWriteAgain(): void {
    startedAtRef.current = Date.now();
    shouldFocusNameRef.current = true;

    if (honeypotRef.current) {
      honeypotRef.current.value = "";
    }

    setSubmitted(null);
    setValues(EMPTY_VALUES);
    setErrors({});
    setServerMessage(null);
    setStatus("idle");
  }

  const fallbackMailto = PUBLIC_CONTACT_EMAIL
    ? `mailto:${PUBLIC_CONTACT_EMAIL}?subject=${encodeURIComponent("Сообщение с сайта Lale")}`
    : null;

  if (status === "success" && submitted) {
    return (
      <div
        className="flex min-h-[31rem] flex-col items-center justify-center rounded-[1.9rem] border border-line bg-surface p-6 text-center shadow-card sm:p-10"
        role="status"
        aria-live="polite"
        data-testid="contact-success"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-good/10 text-good">
          <CheckIcon className="h-7 w-7" />
        </div>
        <h3
          ref={successHeadingRef}
          tabIndex={-1}
          className="mt-5 font-display text-2xl font-semibold tracking-[-0.03em] text-ink focus:outline-none sm:text-[1.75rem]"
        >
          Сообщение у нас!
        </h3>
        <p className="mt-3 max-w-sm text-pretty text-sm leading-relaxed text-muted sm:text-[0.95rem]">
          Спасибо, {submitted.name}. Мы получили сообщение и ответим на{" "}
          <span className="font-semibold text-ink-soft">{submitted.email}</span>{" "}
          в течение рабочего дня.
        </p>
        <button
          type="button"
          onClick={handleWriteAgain}
          className="mt-7 inline-flex h-12 items-center justify-center rounded-full border border-line-strong bg-bg/40 px-6 text-sm font-bold text-ink transition-colors hover:border-ink hover:bg-surface"
        >
          Написать ещё одно
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-[1.9rem] border border-line bg-surface p-5 shadow-card sm:p-8">
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        aria-busy={status === "submitting"}
        data-testid="contact-form"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-name"
              className="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-muted"
            >
              Имя <span className="text-accent">*</span>
            </label>
            <input
              ref={nameInputRef}
              id="contact-name"
              name="name"
              type="text"
              required
              autoComplete="name"
              maxLength={CONTACT_LIMITS.nameMax}
              placeholder="Как к вам обращаться"
              value={values.name}
              onChange={(event) =>
                handleTextChange("name", event.target.value)
              }
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "contact-name-error" : undefined}
              className="field"
            />
            {errors.name ? (
              <p
                id="contact-name-error"
                className="mt-1.5 text-xs font-semibold text-accent"
              >
                {errors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-muted"
            >
              Почта <span className="text-accent">*</span>
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              maxLength={CONTACT_LIMITS.emailMax}
              placeholder="you@example.com"
              value={values.email}
              onChange={(event) =>
                handleTextChange("email", event.target.value)
              }
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={
                errors.email ? "contact-email-error" : undefined
              }
              className="field"
            />
            {errors.email ? (
              <p
                id="contact-email-error"
                className="mt-1.5 text-xs font-semibold text-accent"
              >
                {errors.email}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-4">
          <label
            htmlFor="contact-topic"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-muted"
          >
            Тема <span className="text-accent">*</span>
          </label>
          <div className="relative">
            <select
              id="contact-topic"
              name="topic"
              required
              value={values.topic}
              onChange={(event) =>
                handleTextChange("topic", event.target.value)
              }
              aria-invalid={errors.topic ? true : undefined}
              aria-describedby={
                errors.topic ? "contact-topic-error" : undefined
              }
              className={cn(
                "field cursor-pointer appearance-none pr-11",
                values.topic === "" && "text-muted",
              )}
            >
              <option value="" disabled>
                Выберите тему сообщения
              </option>
              {CONTACT_TOPICS.map((topic) => (
                <option key={topic.value} value={topic.value}>
                  {topic.label}
                </option>
              ))}
            </select>
            <ChevronDownIcon
              aria-hidden="true"
              className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            />
          </div>
          {errors.topic ? (
            <p
              id="contact-topic-error"
              className="mt-1.5 text-xs font-semibold text-accent"
            >
              {errors.topic}
            </p>
          ) : null}
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <label
              htmlFor="contact-message"
              className="text-xs font-bold uppercase tracking-[0.12em] text-muted"
            >
              Сообщение <span className="text-accent">*</span>
            </label>
            <span
              className={cn(
                "text-[0.68rem] font-semibold tabular-nums",
                values.message.length > CONTACT_LIMITS.messageMax - 100
                  ? "text-accent"
                  : "text-muted",
              )}
            >
              {values.message.length} / {CONTACT_LIMITS.messageMax}
            </span>
          </div>
          <textarea
            id="contact-message"
            name="message"
            required
            rows={5}
            maxLength={CONTACT_LIMITS.messageMax}
            placeholder="Коротко опишите вопрос, идею или нашли неточность в переводе…"
            value={values.message}
            onChange={(event) =>
              handleTextChange("message", event.target.value)
            }
            aria-invalid={errors.message ? true : undefined}
            aria-describedby={
              errors.message ? "contact-message-error" : undefined
            }
            className="field min-h-[8.25rem] resize-y"
          />
          {errors.message ? (
            <p
              id="contact-message-error"
              className="mt-1.5 text-xs font-semibold text-accent"
            >
              {errors.message}
            </p>
          ) : null}
        </div>

        <div className="mt-5">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              id="contact-consent"
              name="consent"
              type="checkbox"
              required
              checked={values.consent}
              onChange={(event) =>
                handleConsentChange(event.target.checked)
              }
              aria-invalid={errors.consent ? true : undefined}
              aria-describedby={
                errors.consent ? "contact-consent-error" : undefined
              }
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-accent"
            />
            <span className="text-sm leading-relaxed text-ink-soft">
              Согласен(-на) на обработку имени и почты, чтобы получить ответ
              на это сообщение.
            </span>
          </label>
          {errors.consent ? (
            <p
              id="contact-consent-error"
              className="mt-1.5 pl-7 text-xs font-semibold text-accent"
            >
              {errors.consent}
            </p>
          ) : null}
        </div>

        <div className="hidden" aria-hidden="true">
          <label htmlFor="contact-website">Не заполняйте это поле</label>
          <input
            ref={honeypotRef}
            id="contact-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </div>

        {status === "error" && serverMessage ? (
          <div
            role="alert"
            data-testid="contact-error"
            className="mt-5 flex items-start gap-3 rounded-2xl border border-accent/30 bg-accent-soft px-4 py-3.5 text-sm leading-relaxed text-ink"
          >
            <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <div>
              <p>{serverMessage}</p>
              {fallbackMailto ? (
                <a
                  href={fallbackMailto}
                  className="mt-1.5 inline-flex font-bold text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
                >
                  Написать на {PUBLIC_CONTACT_EMAIL}
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="submit"
            disabled={status === "submitting"}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-bold text-bg transition-all hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-70 disabled:hover:translate-y-0 sm:w-auto"
          >
            {status === "submitting" ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                />
                Отправляем…
              </>
            ) : (
              <>
                Отправить сообщение
                <ArrowRightIcon className="h-4 w-4" />
              </>
            )}
          </button>
          <p className="text-center text-xs leading-relaxed text-muted sm:max-w-[13rem] sm:text-right">
            Обычно отвечаем в течение рабочего дня.
          </p>
        </div>
      </form>
    </div>
  );
}
