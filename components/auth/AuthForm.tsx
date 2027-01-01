"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  ShieldCheckIcon,
  SparkleIcon,
} from "@/components/ui/Icons";
import {
  formatZodError,
  loginSchema,
  registerSchema,
} from "@/lib/auth-shared";
import { TRIAL_DAYS } from "@/lib/subscription";

export interface AuthFormProps {
  mode: "login" | "register";
  nextPath: string;
}

interface AuthResponseBody {
  ok?: boolean;
  code?: string;
  error?: string;
}

export function AuthForm({ mode, nextPath }: AuthFormProps) {
  const isRegister = mode === "register";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchHrefBase = isRegister ? "/login" : "/register";
  const switchHref =
    nextPath !== "/app"
      ? `${switchHrefBase}?next=${encodeURIComponent(nextPath)}`
      : switchHrefBase;

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (submitting) {
      return;
    }

    setError(null);
    setInfoNotice(null);

    const payload = isRegister
      ? { name: name.trim(), email: email.trim(), password }
      : { email: email.trim(), password };

    const localCheck = isRegister
      ? registerSchema.safeParse(payload)
      : loginSchema.safeParse(payload);

    if (!localCheck.success) {
      setError(formatZodError(localCheck.error));
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        isRegister ? "/api/auth/register" : "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        },
      );

      let data: AuthResponseBody = {};
      try {
        data = (await response.json()) as AuthResponseBody;
      } catch {
        data = {};
      }

      if (!response.ok || !data.ok) {
        if (data.code === "DATABASE_NOT_CONFIGURED" || response.status === 503) {
          setInfoNotice(
            data.error ??
              "База аккаунтов сейчас подключается владельцем сайта. А пока можно позаниматься на главной странице.",
          );
        } else {
          setError(
            data.error ??
              "Не удалось выполнить запрос. Проверьте данные и попробуйте ещё раз.",
          );
        }
        setSubmitting(false);
        return;
      }

      // Полная перезагрузка гарантирует, что серверные layout кабинета увидят новую сессию.
      window.location.assign(nextPath);
    } catch {
      setError(
        "Нет соединения с сервером. Проверьте интернет и попробуйте ещё раз.",
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="rounded-[2rem] border border-line bg-surface p-6 shadow-card sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1.5 text-xs font-bold text-accent">
          <SparkleIcon className="h-3.5 w-3.5" />
          {isRegister
            ? `${TRIAL_DAYS} дней бесплатно · карта не нужна`
            : "Вход в личный кабинет"}
        </div>

        <h1 className="mt-5 font-display text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-3xl">
          {isRegister ? "Создайте аккаунт Lale" : "С возвращением!"}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {isRegister
            ? "Тренажёр, словарь 5000, грамматика, азбука, очки XP и сохранение прогресса на любом устройстве."
            : "Ваши слова, серия дней и очки опыта ждут вас на сервере — продолжим с того места, где вы остановились."}
        </p>

        <form
          className="mt-7 space-y-4"
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          data-testid="auth-form"
          data-mode={mode}
        >
          {error ? (
            <div
              role="alert"
              data-testid="auth-error"
              className="flex items-start gap-3 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3 text-sm font-medium leading-relaxed text-ink"
            >
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <p>{error}</p>
            </div>
          ) : null}

          {infoNotice ? (
            <div
              role="status"
              data-testid="auth-service-notice"
              className="rounded-2xl border border-deck-amber/40 bg-surface-2 px-4 py-3.5 text-sm leading-relaxed text-ink"
            >
              <p className="font-semibold">{infoNotice}</p>
              <Link
                href="/"
                className="mt-2 inline-flex items-center gap-1.5 font-bold text-accent hover:underline"
              >
                Перейти к демо на главной
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : null}

          {isRegister ? (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-bold uppercase tracking-[0.12em] text-muted"
              >
                Имя
              </label>
              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Анна"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={60}
                data-testid="auth-name"
                className="mt-2 h-12 w-full rounded-2xl border border-line bg-bg/60 px-4 text-sm font-semibold text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-accent"
              />
            </div>
          ) : null}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-bold uppercase tracking-[0.12em] text-muted"
            >
              E-mail
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              maxLength={254}
              data-testid="auth-email"
              className="mt-2 h-12 w-full rounded-2xl border border-line bg-bg/60 px-4 text-sm font-semibold text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-accent"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="auth-password"
                className="block text-xs font-bold uppercase tracking-[0.12em] text-muted"
              >
                Пароль
              </label>
              {isRegister ? (
                <span className="text-[0.7rem] font-semibold text-muted">
                  от 8 символов, буква и цифра
                </span>
              ) : null}
            </div>
            <div className="relative mt-2">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={
                  isRegister ? "new-password" : "current-password"
                }
                placeholder={isRegister ? "Придумайте пароль" : "Ваш пароль"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                maxLength={128}
                data-testid="auth-password"
                className="h-12 w-full rounded-2xl border border-line bg-bg/60 py-3 pl-4 pr-12 text-sm font-semibold text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-accent"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={
                  showPassword ? "Скрыть пароль" : "Показать пароль"
                }
                aria-pressed={showPassword}
                className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              >
                {showPassword ? (
                  <EyeOffIcon className="h-4.5 w-4.5" />
                ) : (
                  <EyeIcon className="h-4.5 w-4.5" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            data-testid="auth-submit"
            className="mt-2 inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-extrabold text-on-accent shadow-soft transition-all hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? isRegister
                ? "Создаём аккаунт…"
                : "Входим…"
              : isRegister
                ? "Создать аккаунт и начать бесплатно"
                : "Войти в кабинет"}
            {!submitting ? <ArrowRightIcon className="h-4 w-4" /> : null}
          </button>
        </form>

        <ul className="mt-5 space-y-2 text-xs text-muted">
          <li className="flex items-center gap-2">
            <CheckIcon className="h-3.5 w-3.5 shrink-0 text-good" />
            {isRegister
              ? "2 месяца бесплатно, далее 79 000 сум/мес — без автосписаний"
              : "Прогресс и XP синхронизированы с вашим аккаунтом"}
          </li>
          <li className="flex items-center gap-2">
            <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0 text-good" />
            Пароль хранится только в виде защищённого хеша
          </li>
        </ul>

        <div className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
          {isRegister ? (
            <>
              Уже есть аккаунт?{" "}
              <Link
                href={switchHref}
                className="font-bold text-accent hover:underline"
                data-testid="auth-switch"
              >
                Войти
              </Link>
            </>
          ) : (
            <>
              Ещё нет аккаунта?{" "}
              <Link
                href={switchHref}
                className="font-bold text-accent hover:underline"
                data-testid="auth-switch"
              >
                Зарегистрироваться бесплатно
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
