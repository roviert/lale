"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { useAccount } from "@/components/platform/account-context";
import { CheckIcon, UserIcon } from "@/components/ui/Icons";
import { formatRuDate } from "@/lib/subscription";
import { countLearned } from "@/lib/srs";
import { VOCAB_WORDS, countVocabStatuses } from "@/lib/vocab";

export function ProfileView() {
  const router = useRouter();
  const {
    user,
    levelInfo,
    bundle,
    hydrated,
    resetProgress,
    refreshAccount,
    logout,
  } = useAccount();

  const [name, setName] = useState(user.name);
  const [nameStatus, setNameStatus] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const vocabCounts = countVocabStatuses(VOCAB_WORDS, bundle.vocab);
  const learnedCards = hydrated ? countLearned(bundle.trainer) : 0;

  async function handleSaveName(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (savingName) return;
    setNameStatus(null);
    setNameError(null);

    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      setNameError("Имя должно быть от 2 до 60 символов");
      return;
    }

    setSavingName(true);
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "name", name: trimmed }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !data?.ok) {
        setNameError(data?.error ?? "Не удалось сохранить имя");
      } else {
        await refreshAccount();
        setNameStatus("Имя сохранено");
        router.refresh();
      }
    } catch {
      setNameError("Нет соединения с сервером");
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (savingPassword) return;
    setPasswordMessage(null);
    setPasswordError(null);

    if (newPassword.length < 8 || !/[a-zA-Zа-яА-ЯёЁ]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPasswordError("Новый пароль: минимум 8 символов, хотя бы одна буква и одна цифра");
      return;
    }

    setSavingPassword(true);
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          action: "password",
          currentPassword,
          newPassword,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        message?: string;
      } | null;

      if (!response.ok || !data?.ok) {
        setPasswordError(data?.error ?? "Не удалось сменить пароль");
      } else {
        setCurrentPassword("");
        setNewPassword("");
        setPasswordMessage(
          data.message ?? "Пароль обновлён. Сессии на других устройствах завершены.",
        );
      }
    } catch {
      setPasswordError("Нет соединения с сервером");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleReset(scope: "trainer" | "vocab" | "all"): Promise<void> {
    const labels: Record<typeof scope, string> = {
      trainer: "прогресс тренажёра карточек",
      vocab: "отметки в словаре 5000 слов",
      all: "весь учебный прогресс (тренажёр, словарь 5000 и грамматику)",
    };
    const confirmed = window.confirm(
      `Сбросить ${labels[scope]}? Уже начисленные очки XP останутся в аккаунте, но повторно получить бонусы за те же слова не получится.`,
    );
    if (!confirmed) {
      return;
    }

    setResetting(true);
    setResetMessage(null);
    const ok = await resetProgress(scope);
    setResetting(false);
    setResetMessage(
      ok
        ? "Учебные отметки сброшены. Ваши очки XP сохранены."
        : "Не удалось сбросить прогресс. Попробуйте ещё раз.",
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="min-w-0 rounded-[1.75rem] border border-line bg-surface p-6 shadow-soft sm:p-7" data-testid="profile-info-card">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <UserIcon className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-semibold text-ink" data-testid="profile-display-name">
                {user.name}
              </h2>
              <p
                className="break-all text-sm text-muted"
                data-testid="profile-email"
              >
                {user.email}
              </p>
            </div>
          </div>

          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3 border-b border-line pb-2.5">
              <dt className="text-muted">Уровень</dt>
              <dd className="font-bold text-ink" data-testid="profile-level">
                {levelInfo.level} · {levelInfo.title}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-line pb-2.5">
              <dt className="text-muted">Очки опыта</dt>
              <dd className="font-extrabold text-accent tabular-nums" data-testid="profile-xp">
                {levelInfo.totalXp} XP
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-line pb-2.5">
              <dt className="text-muted">Изучено карточек</dt>
              <dd className="font-bold text-ink">{learnedCards} из 84</dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-line pb-2.5">
              <dt className="text-muted">Выучено в словаре 5000</dt>
              <dd className="font-bold text-ink">{vocabCounts.learned} слов</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Аккаунт создан</dt>
              <dd className="font-bold text-ink">{formatRuDate(user.createdAt)}</dd>
            </div>
          </dl>
        </section>

        <section className="min-w-0 rounded-[1.75rem] border border-line bg-surface p-6 shadow-soft sm:p-7">
          <h2 className="font-display text-lg font-semibold text-ink">Изменить имя</h2>
          <form onSubmit={(event) => void handleSaveName(event)} className="mt-4 space-y-4">
            {nameError ? (
              <p role="alert" data-testid="profile-name-error" className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-ink">
                {nameError}
              </p>
            ) : null}
            {nameStatus ? (
              <p role="status" data-testid="profile-name-success" className="flex items-center gap-2 rounded-xl bg-surface-2 px-3.5 py-2.5 text-xs font-semibold text-good">
                <CheckIcon className="h-4 w-4" />
                {nameStatus}
              </p>
            ) : null}
            <div>
              <label htmlFor="profile-name-input" className="block text-xs font-bold uppercase tracking-[0.1em] text-muted">
                Ваше имя
              </label>
              <input
                id="profile-name-input"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={60}
                data-testid="profile-name-input"
                className="mt-2 h-11 w-full rounded-2xl border border-line bg-bg/60 px-4 text-sm font-semibold text-ink outline-none focus:border-accent"
              />
            </div>
            <button
              type="submit"
              disabled={savingName}
              data-testid="profile-name-submit"
              className="inline-flex h-11 items-center justify-center rounded-full bg-ink px-6 text-xs font-bold text-bg transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {savingName ? "Сохраняем…" : "Сохранить имя"}
            </button>
          </form>
        </section>
      </div>

      <section className="rounded-[1.75rem] border border-line bg-surface p-6 shadow-soft sm:p-7">
        <h2 className="font-display text-lg font-semibold text-ink">Смена пароля</h2>
        <p className="mt-1 text-xs text-muted">
          После смены пароля сессии на других устройствах будут завершены, а это устройство останется в аккаунте.
        </p>
        <form
          onSubmit={(event) => void handleChangePassword(event)}
          className="mt-5 grid gap-4 md:grid-cols-3 md:items-end"
        >
          <div>
            <label htmlFor="profile-current-password" className="block text-xs font-bold uppercase tracking-[0.1em] text-muted">
              Текущий пароль
            </label>
            <input
              id="profile-current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
              data-testid="profile-current-password"
              className="mt-2 h-11 w-full rounded-2xl border border-line bg-bg/60 px-4 text-sm font-semibold text-ink outline-none focus:border-accent"
            />
          </div>
          <div>
            <label htmlFor="profile-new-password" className="block text-xs font-bold uppercase tracking-[0.1em] text-muted">
              Новый пароль
            </label>
            <input
              id="profile-new-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
              minLength={8}
              data-testid="profile-new-password"
              className="mt-2 h-11 w-full rounded-2xl border border-line bg-bg/60 px-4 text-sm font-semibold text-ink outline-none focus:border-accent"
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            data-testid="profile-password-submit"
            className="inline-flex h-11 items-center justify-center rounded-full bg-ink px-6 text-xs font-bold text-bg transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {savingPassword ? "Меняем…" : "Обновить пароль"}
          </button>
        </form>
        {passwordError ? (
          <p role="alert" data-testid="profile-password-error" className="mt-4 rounded-xl bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-ink">
            {passwordError}
          </p>
        ) : null}
        {passwordMessage ? (
          <p role="status" data-testid="profile-password-success" className="mt-4 rounded-xl bg-surface-2 px-3.5 py-2.5 text-xs font-semibold text-good">
            {passwordMessage}
          </p>
        ) : null}
      </section>

      <section className="rounded-[1.75rem] border border-line bg-surface p-6 shadow-soft sm:p-7">
        <h2 className="font-display text-lg font-semibold text-ink">Управление данными</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Сброс очищает учебные отметки, но сохраняет уже заработанные очки XP и уровень — бонусы за одни и те же слова не начисляются дважды.
        </p>
        {resetMessage ? (
          <p role="status" data-testid="profile-reset-message" className="mt-4 rounded-xl bg-surface-2 px-3.5 py-2.5 text-xs font-semibold text-ink">
            {resetMessage}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={resetting}
            onClick={() => void handleReset("trainer")}
            data-testid="profile-reset-trainer"
            className="inline-flex h-11 items-center justify-center rounded-full border border-line-strong px-4 text-xs font-bold text-ink hover:bg-surface-2 disabled:opacity-50"
          >
            Сбросить тренажёр
          </button>
          <button
            type="button"
            disabled={resetting}
            onClick={() => void handleReset("vocab")}
            data-testid="profile-reset-vocab"
            className="inline-flex h-11 items-center justify-center rounded-full border border-line-strong px-4 text-xs font-bold text-ink hover:bg-surface-2 disabled:opacity-50"
          >
            Сбросить словарь 5000
          </button>
          <button
            type="button"
            disabled={resetting}
            onClick={() => void handleReset("all")}
            data-testid="profile-reset-all"
            className="inline-flex h-11 items-center justify-center rounded-full border border-accent/50 px-4 text-xs font-bold text-accent hover:bg-accent-soft disabled:opacity-50"
          >
            Сбросить весь прогресс
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            data-testid="profile-logout"
            className="inline-flex h-11 items-center justify-center rounded-full bg-accent px-5 text-xs font-bold text-on-accent hover:bg-accent-strong sm:ml-auto"
          >
            Выйти из аккаунта
          </button>
        </div>
      </section>
    </div>
  );
}
