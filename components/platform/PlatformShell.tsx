"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useState,
  type ComponentType,
  type ReactNode,
  type SVGProps,
} from "react";

import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useAccount } from "@/components/platform/account-context";
import {
  BookIcon,
  ClockIcon,
  CloseIcon,
  CompassIcon,
  CreditCardIcon,
  CrownIcon,
  GridIcon,
  LayersIcon,
  ListIcon,
  LogoutIcon,
  MenuIcon,
  SparkleIcon,
  StarIcon,
  TypeIcon,
  UserIcon,
} from "@/components/ui/Icons";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/cn";
import { formatDaysShort, pluralizeRu } from "@/lib/format";
import { formatRuDate } from "@/lib/subscription";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

interface NavItem {
  href: string;
  label: string;
  testId: string;
  icon: IconComponent;
  exact?: boolean;
}

const LEARN_ITEMS: readonly NavItem[] = [
  {
    href: "/app",
    label: "Обзор",
    testId: "nav-overview",
    icon: GridIcon,
    exact: true,
  },
  {
    href: "/app/trainer",
    label: "Тренажёр",
    testId: "nav-trainer",
    icon: LayersIcon,
  },
  {
    href: "/app/words",
    label: "Слова (колоды)",
    testId: "nav-words",
    icon: ListIcon,
  },
  {
    href: "/app/vocab",
    label: "Словарь 5000",
    testId: "nav-vocab",
    icon: BookIcon,
  },
  {
    href: "/app/grammar",
    label: "Грамматика",
    testId: "nav-grammar",
    icon: TypeIcon,
  },
  {
    href: "/app/alphabet",
    label: "Азбука",
    testId: "nav-alphabet",
    icon: CompassIcon,
  },
];

const GRAMMAR_SUBLINKS = [
  { href: "/app/grammar/verbs", label: "Времена глаголов" },
  { href: "/app/grammar/nouns", label: "Падежи существительных" },
  { href: "/app/grammar/pronouns", label: "Местоимения" },
] as const;

const ACCOUNT_ITEMS: readonly NavItem[] = [
  {
    href: "/app/billing",
    label: "Подписка",
    testId: "nav-billing",
    icon: CreditCardIcon,
  },
  {
    href: "/pricing",
    label: "Тарифы",
    testId: "nav-pricing",
    icon: CrownIcon,
  },
  {
    href: "/app/profile",
    label: "Профиль",
    testId: "nav-profile",
    icon: UserIcon,
  },
];

function isItemActive(pathname: string, item: NavItem): boolean {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function SidebarContent({
  onNavigate,
  onCloseMobile,
  isMobile = false,
}: {
  onNavigate?: () => void;
  onCloseMobile?: () => void;
  isMobile?: boolean;
}) {
  const pathname = usePathname();
  const { user, access, levelInfo, syncStatus, syncError, logout } = useAccount();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout(): Promise<void> {
    if (loggingOut) {
      return;
    }
    setLoggingOut(true);
    await logout();
  }

  const syncLabel =
    syncStatus === "syncing"
      ? "Сохраняем в аккаунт…"
      : syncStatus === "pending"
        ? "Есть несохранённые изменения…"
        : syncStatus === "error"
          ? "Нет синхронизации — повторим"
          : syncStatus === "loading"
            ? "Загружаем прогресс…"
            : "Прогресс сохранён в аккаунте";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-3 px-5 pb-4 pt-5">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[0.65rem] font-extrabold uppercase tracking-[0.12em] text-accent">
            Кабинет
          </span>
        </div>
        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Закрыть меню кабинета"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink hover:bg-surface-2"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        {/* Карточка уровня и XP */}
        <div
          className="mb-5 rounded-2xl border border-line bg-bg/70 p-4"
          data-testid="sidebar-level-card"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-accent">
              <StarIcon className="h-3.5 w-3.5" />
              Уровень {levelInfo.level}
            </span>
            <span
              className="text-sm font-extrabold text-ink tabular-nums"
              data-testid="sidebar-xp"
            >
              {levelInfo.totalXp} XP
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-muted">{levelInfo.title}</p>
          <div
            className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2"
            role="progressbar"
            aria-label="Прогресс уровня"
            aria-valuemin={0}
            aria-valuemax={levelInfo.xpForNextLevel}
            aria-valuenow={levelInfo.xpIntoLevel}
          >
            <div
              className="h-full rounded-full bg-accent transition-all"
              style={{
                width: `${Math.max(3, Math.round(levelInfo.progressFraction * 100))}%`,
              }}
            />
          </div>
          <p className="mt-2 text-[0.7rem] text-muted">
            До следующего уровня: {Math.max(0, levelInfo.nextLevelXp - levelInfo.totalXp)} XP
          </p>
        </div>

        <nav aria-label="Разделы личного кабинета" className="space-y-1">
          <p className="px-3 pb-2 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-muted">
            Обучение
          </p>
          {LEARN_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(pathname, item);
            return (
              <div key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  data-testid={item.testId}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                    active
                      ? "bg-accent-soft font-bold text-accent"
                      : "text-ink-soft hover:bg-surface-2 hover:text-ink",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4.5 w-4.5 shrink-0",
                      active ? "text-accent" : "text-muted",
                    )}
                  />
                  <span>{item.label}</span>
                </Link>

                {item.href === "/app/grammar" ? (
                  <ul
                    className="mb-1 ml-6 mt-1 space-y-0.5 border-l border-line pl-3"
                    aria-label="Темы грамматики"
                  >
                    {GRAMMAR_SUBLINKS.map((sub) => {
                      const subActive = pathname === sub.href;
                      return (
                        <li key={sub.href}>
                          <Link
                            href={sub.href}
                            onClick={onNavigate}
                            aria-current={subActive ? "page" : undefined}
                            className={cn(
                              "block rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
                              subActive
                                ? "bg-surface-2 font-bold text-accent"
                                : "text-muted hover:bg-surface-2 hover:text-ink",
                            )}
                          >
                            {sub.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            );
          })}

          <p className="px-3 pb-2 pt-5 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-muted">
            Аккаунт
          </p>
          {ACCOUNT_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/pricing"
                ? false
                : isItemActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                data-testid={item.testId}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                  active
                    ? "bg-accent-soft font-bold text-accent"
                    : "text-ink-soft hover:bg-surface-2 hover:text-ink",
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "h-4.5 w-4.5 shrink-0",
                      active ? "text-accent" : "text-muted",
                    )}
                  />
                  <span>{item.label}</span>
                </span>
                {item.href === "/app/billing" ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[0.68rem] font-extrabold tabular-nums",
                      access.hasAccess
                        ? "bg-surface-2 text-ink-soft"
                        : "bg-accent text-on-accent",
                    )}
                    data-testid="sidebar-access-badge"
                  >
                    {access.hasAccess ? `${access.daysLeft} дн.` : "Оплата"}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-line bg-surface p-4">
        <Link
          href="/app/billing"
          onClick={onNavigate}
          className="mb-3 block rounded-2xl border border-line bg-bg/70 p-3 transition-colors hover:border-accent/40"
          data-testid="sidebar-subscription-card"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-ink">
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="h-3.5 w-3.5 text-accent" />
              {access.label}
            </span>
          </div>
          <p className="mt-1 text-[0.72rem] leading-snug text-muted">
            {access.status === "expired"
              ? "Продлите за 79 000 сум/мес"
              : access.status === "active"
                ? `Оплачено до ${formatRuDate(access.endsAt)}`
                : `Осталось ${formatDaysShort(access.daysLeft)} бесплатно`}
          </p>
        </Link>

        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-extrabold text-accent"
          >
            {user.name.trim().slice(0, 1).toUpperCase() || "L"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-ink" data-testid="sidebar-user-name">
              {user.name}
            </p>
            <p className="truncate text-[0.7rem] text-muted">{user.email}</p>
          </div>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            aria-label="Выйти из аккаунта"
            title="Выйти из аккаунта"
            data-testid="logout-button"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent disabled:opacity-50"
          >
            <LogoutIcon className="h-4.5 w-4.5" />
          </button>
        </div>

        <p
          className={cn(
            "mt-3 flex items-center gap-1.5 text-[0.68rem] font-semibold",
            syncStatus === "error" ? "text-accent" : "text-muted",
          )}
          data-testid="sync-status"
          data-state={syncStatus}
          title={syncError ?? undefined}
        >
          <SparkleIcon className="h-3 w-3 shrink-0" />
          <span className="truncate">{syncLabel}</span>
        </p>
      </div>
    </div>
  );
}

export function PlatformShell({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { levelInfo, xpGain, dismissXpGain } = useAccount();

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerOpen]);

  return (
    <div className="min-h-screen bg-bg lg:pl-72">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-line bg-surface lg:block">
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-bg/92 px-4 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="platform-drawer"
            aria-label="Открыть меню кабинета"
            data-testid="platform-menu-button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink"
          >
            <MenuIcon className="h-5 w-5" />
          </button>
          <Logo />
        </div>

        <Link
          href="/app/profile"
          className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1.5 text-xs font-extrabold text-accent"
        >
          <StarIcon className="h-3.5 w-3.5" />
          <span data-testid="mobile-xp">{levelInfo.totalXp} XP</span>
        </Link>
      </header>

      {drawerOpen ? (
        <div
          id="platform-drawer"
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Меню личного кабинета"
          data-testid="platform-drawer"
        >
          <button
            type="button"
            aria-label="Закрыть меню (фон)"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 h-full w-full bg-black/50 backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 left-0 w-[min(20rem,88vw)] bg-surface shadow-card">
            <SidebarContent
              isMobile
              onNavigate={() => setDrawerOpen(false)}
              onCloseMobile={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
        {children}
      </main>

      {xpGain ? (
        <div
          role="status"
          aria-live="polite"
          data-testid="xp-gain-toast"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-2xl border border-accent/30 bg-surface px-4 py-3 shadow-card"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-soft text-accent">
            <SparkleIcon className="h-4.5 w-4.5" />
          </span>
          <div>
            <p className="text-sm font-extrabold text-ink">+{xpGain.amount} XP</p>
            <p className="text-[0.7rem] text-muted">
              {xpGain.amount === 1
                ? pluralizeRu(1, ["очко опыта", "очка опыта", "очков опыта"])
                : "очков опыта в ваш аккаунт"}
            </p>
          </div>
          <button
            type="button"
            onClick={dismissXpGain}
            aria-label="Скрыть уведомление о XP"
            className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
