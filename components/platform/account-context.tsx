"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type SetStateAction,
} from "react";

import type { PublicUser } from "@/lib/auth-shared";
import {
  GRAMMAR_PROGRESS_VERSION,
  createEmptyGrammarProgress,
  type GrammarProgress,
  type GrammarTopicId,
} from "@/lib/grammarTopics";
import type { UserProgressBundle } from "@/lib/progress-types";
import {
  type SubscriptionAccess,
} from "@/lib/subscription";
import {
  TRAINER_STORAGE_KEY,
  createInitialState,
  sanitizeTrainerState,
  type TrainerState,
} from "@/lib/srs";
import {
  VOCAB_STORAGE_KEY,
  createEmptyVocabProgress,
  sanitizeVocabProgress,
  type VocabProgress,
} from "@/lib/vocab";
import {
  getLevelInfo,
  mergeTrainerStates,
  mergeVocabProgress,
  type LevelInfo,
} from "@/lib/xp";

export type SyncStatus =
  | "loading"
  | "pending"
  | "syncing"
  | "saved"
  | "error";

export interface XpGainNotice {
  amount: number;
  id: number;
}

export interface AccountContextValue {
  user: PublicUser;
  access: SubscriptionAccess;
  levelInfo: LevelInfo;
  paidUntil: number | null;
  bundle: UserProgressBundle;
  hydrated: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  xpGain: XpGainNotice | null;
  dismissXpGain: () => void;
  updateTrainer: (updater: SetStateAction<TrainerState>) => void;
  updateVocab: (updater: SetStateAction<VocabProgress>) => void;
  markGrammarTopic: (topicId: GrammarTopicId) => void;
  resetProgress: (scope: "trainer" | "vocab" | "all") => Promise<boolean>;
  refreshAccount: () => Promise<boolean>;
  flushProgress: () => Promise<void>;
  logout: () => Promise<void>;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export function useOptionalAccount(): AccountContextValue | null {
  return useContext(AccountContext);
}

export function useAccount(): AccountContextValue {
  const value = useContext(AccountContext);
  if (!value) {
    throw new Error("useAccount must be used inside AccountProvider");
  }
  return value;
}

function createEmptyBundle(): UserProgressBundle {
  return {
    trainer: createInitialState(),
    vocab: createEmptyVocabProgress(),
    grammar: createEmptyGrammarProgress(),
  };
}

interface ProgressGetResponse {
  ok?: boolean;
  error?: string;
  progress?: UserProgressBundle;
  xp?: number;
  levelInfo?: LevelInfo;
  access?: SubscriptionAccess;
}

interface ProgressPostResponse {
  ok?: boolean;
  error?: string;
  progress?: UserProgressBundle;
  xp?: number;
  awardedXp?: number;
  levelInfo?: LevelInfo;
  access?: SubscriptionAccess;
}

interface AccountMeResponse {
  ok?: boolean;
  user?: PublicUser | null;
  access?: SubscriptionAccess | null;
  paidUntil?: number | null;
  levelInfo?: LevelInfo;
}

export interface AccountProviderProps {
  initialUser: PublicUser;
  initialAccess: SubscriptionAccess;
  initialLevelInfo: LevelInfo;
  initialPaidUntil: number | null;
  children: ReactNode;
}

export function AccountProvider({
  initialUser,
  initialAccess,
  initialLevelInfo,
  initialPaidUntil,
  children,
}: AccountProviderProps) {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser>(initialUser);
  const [access, setAccess] = useState<SubscriptionAccess>(initialAccess);
  const [levelInfo, setLevelInfo] = useState<LevelInfo>(initialLevelInfo);
  const [paidUntil, setPaidUntil] = useState<number | null>(initialPaidUntil);
  const [bundle, setBundle] = useState<UserProgressBundle>(createEmptyBundle);
  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("loading");
  const [syncError, setSyncError] = useState<string | null>(null);
  const [xpGain, setXpGain] = useState<XpGainNotice | null>(null);

  const initialUserId = initialUser.id;

  const syncRef = useRef<{
    bundle: UserProgressBundle;
    dirty: boolean;
    removedVocab: Set<string>;
    localRev: number;
  }>({
    bundle: createEmptyBundle(),
    dirty: false,
    removedVocab: new Set<string>(),
    localRev: 0,
  });

  const inFlightRef = useRef<Promise<boolean> | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushRef = useRef<() => Promise<void>>(async () => {});

  const runPush = useCallback(async (): Promise<boolean> => {
    const s = syncRef.current;
    if (!s.dirty && s.removedVocab.size === 0) {
      setSyncStatus((prev) =>
        prev === "syncing" || prev === "pending" ? "saved" : prev,
      );
      return true;
    }

    s.dirty = false;
    const removedBatch = Array.from(s.removedVocab);
    const payload = {
      trainer: s.bundle.trainer,
      vocab: s.bundle.vocab,
      grammar: s.bundle.grammar,
      removedVocabIds: removedBatch,
    };
    const sentRev = s.localRev;

    setSyncStatus("syncing");

    try {
      const response = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      const data = (await response
        .json()
        .catch(() => null)) as ProgressPostResponse | null;

      if (!response.ok || !data?.ok || data.xp === undefined || !data.levelInfo) {
        s.dirty = true;
        setSyncStatus("error");
        setSyncError(
          data?.error ??
            "Не удалось синхронизировать прогресс. Мы повторим попытку автоматически.",
        );
        if (response.status === 401) {
          router.push("/login");
        }
        return false;
      }

      for (const key of removedBatch) {
        if (!(key in s.bundle.vocab.status)) {
          s.removedVocab.delete(key);
        }
      }

      const nextXp = data.xp;
      setUser((prev) => (prev.xp === nextXp ? prev : { ...prev, xp: nextXp }));
      setLevelInfo(data.levelInfo);
      if (data.access) {
        setAccess(data.access);
      }

      if (typeof data.awardedXp === "number" && data.awardedXp > 0) {
        setXpGain({ amount: data.awardedXp, id: Date.now() });
      }

      if (s.localRev === sentRev && data.progress) {
        s.bundle = data.progress;
        setBundle(data.progress);
      }

      setSyncStatus(s.dirty || s.removedVocab.size > 0 ? "pending" : "saved");
      setSyncError(null);
      return true;
    } catch {
      s.dirty = true;
      setSyncStatus("error");
      setSyncError(
        "Нет связи с сервером. Изменения будут отправлены автоматически, когда соединение восстановится.",
      );
      return false;
    }
  }, [router]);

  const flushProgress = useCallback(async (): Promise<void> => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    for (let guard = 0; guard < 20; guard += 1) {
      const current = inFlightRef.current;
      if (current) {
        await current;
        continue;
      }

      const s = syncRef.current;
      if (!s.dirty && s.removedVocab.size === 0) {
        return;
      }

      const task = runPush();
      inFlightRef.current = task;
      let ok = false;
      try {
        ok = await task;
      } finally {
        if (inFlightRef.current === task) {
          inFlightRef.current = null;
        }
      }

      if (!ok) {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
        }
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          void flushRef.current();
        }, 5_000);
        return;
      }
    }
  }, [runPush]);

  const schedulePush = useCallback((delay = 650) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void flushRef.current();
    }, delay);
  }, []);

  useEffect(() => {
    flushRef.current = flushProgress;
  }, [flushProgress]);

  // Загрузка прогресса с сервера и однократный перенос гостевого localStorage.
  useEffect(() => {
    let cancelled = false;

    async function loadInitial(): Promise<void> {
      try {
        const response = await fetch("/api/progress", {
          credentials: "same-origin",
          cache: "no-store",
        });
        const data = (await response
          .json()
          .catch(() => null)) as ProgressGetResponse | null;

        if (cancelled) {
          return;
        }

        if (!response.ok || !data?.ok || !data.progress) {
          setSyncStatus("error");
          setSyncError(
            data?.error ?? "Не удалось загрузить прогресс из аккаунта.",
          );
          setHydrated(true);
          return;
        }

        let nextBundle = data.progress;
        let shouldPushImport = false;

        try {
          const flagKey = `lale.accountImport.${initialUserId}`;
          const alreadyImported =
            window.localStorage.getItem(flagKey) === "1";

          if (!alreadyImported) {
            const rawTrainer = window.localStorage.getItem(TRAINER_STORAGE_KEY);
            const rawVocab = window.localStorage.getItem(VOCAB_STORAGE_KEY);
            const guestTrainer = rawTrainer
              ? sanitizeTrainerState(JSON.parse(rawTrainer))
              : null;
            const guestVocab = rawVocab
              ? sanitizeVocabProgress(JSON.parse(rawVocab))
              : null;

            const hasGuestTrainer = Boolean(
              guestTrainer &&
                Object.keys(guestTrainer.progress).length > 0,
            );
            const hasGuestVocab = Boolean(
              guestVocab && Object.keys(guestVocab.status).length > 0,
            );

            if (hasGuestTrainer && guestTrainer) {
              nextBundle = {
                ...nextBundle,
                trainer: mergeTrainerStates(
                  nextBundle.trainer,
                  guestTrainer,
                ),
              };
            }
            if (hasGuestVocab && guestVocab) {
              nextBundle = {
                ...nextBundle,
                vocab: mergeVocabProgress(nextBundle.vocab, guestVocab),
              };
            }

            shouldPushImport = hasGuestTrainer || hasGuestVocab;
            window.localStorage.setItem(flagKey, "1");
          }
        } catch {
          // Если localStorage недоступен — работаем только с серверным прогрессом.
        }

        if (cancelled) {
          return;
        }

        const s = syncRef.current;
        if (s.localRev > 0) {
          // Пользователь успел внести изменения, пока шёл GET — объединяем, а не затираем.
          nextBundle = {
            trainer: mergeTrainerStates(nextBundle.trainer, s.bundle.trainer),
            vocab: mergeVocabProgress(nextBundle.vocab, s.bundle.vocab),
            grammar: nextBundle.grammar,
          };
          for (const topicId of Object.keys(s.bundle.grammar.completed)) {
            const localTs = s.bundle.grammar.completed[topicId];
            if (localTs !== undefined) {
              nextBundle.grammar.completed[topicId] = Math.min(
                nextBundle.grammar.completed[topicId] ?? localTs,
                localTs,
              );
            }
          }
          s.dirty = true;
          shouldPushImport = true;
        }
        s.bundle = nextBundle;
        setBundle(nextBundle);

        if (typeof data.xp === "number") {
          const nextXp = data.xp;
          setUser((prev) =>
            prev.xp === nextXp ? prev : { ...prev, xp: nextXp },
          );
          setLevelInfo(data.levelInfo ?? getLevelInfo(nextXp));
        }
        if (data.access) {
          setAccess(data.access);
        }

        setHydrated(true);
        setSyncStatus(shouldPushImport ? "pending" : "saved");

        if (shouldPushImport) {
          s.dirty = true;
          schedulePush(150);
        }
      } catch {
        if (cancelled) {
          return;
        }
        setSyncStatus("error");
        setSyncError(
          "Нет связи с сервером — прогресс временно недоступен. Обновите страницу.",
        );
        setHydrated(true);
      }
    }

    void loadInitial();

    return () => {
      cancelled = true;
    };
  }, [initialUserId, schedulePush]);

  // Автоматическое скрытие уведомления о начисленном XP.
  useEffect(() => {
    if (!xpGain) {
      return;
    }
    const timeoutId = setTimeout(() => setXpGain(null), 3_800);
    return () => clearTimeout(timeoutId);
  }, [xpGain]);

  // Отправка несохранённого при скрытии вкладки или закрытии страницы.
  useEffect(() => {
    function sendPending(): void {
      const s = syncRef.current;
      if (!s.dirty && s.removedVocab.size === 0) {
        return;
      }
      const payload = {
        trainer: s.bundle.trainer,
        vocab: s.bundle.vocab,
        grammar: s.bundle.grammar,
        removedVocabIds: Array.from(s.removedVocab),
      };
      void fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        keepalive: true,
        body: JSON.stringify(payload),
      })
        .then((response) => {
          if (response.ok) {
            s.dirty = false;
          }
        })
        .catch(() => {});
    }

    function handleVisibility(): void {
      if (document.visibilityState === "hidden") {
        sendPending();
      }
    }

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", sendPending);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", sendPending);
    };
  }, []);

  // Очистка таймера при размонтировании провайдера.
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const updateTrainer = useCallback(
    (updater: SetStateAction<TrainerState>) => {
      const s = syncRef.current;
      const nextTrainer =
        typeof updater === "function" ? updater(s.bundle.trainer) : updater;
      const nextBundle: UserProgressBundle = {
        ...s.bundle,
        trainer: nextTrainer,
      };
      s.bundle = nextBundle;
      s.dirty = true;
      s.localRev += 1;
      setBundle(nextBundle);
      setSyncStatus("pending");
      schedulePush();
    },
    [schedulePush],
  );

  const updateVocab = useCallback(
    (updater: SetStateAction<VocabProgress>) => {
      const s = syncRef.current;
      const nextVocab =
        typeof updater === "function" ? updater(s.bundle.vocab) : updater;

      for (const key of Object.keys(s.bundle.vocab.status)) {
        if (!(key in nextVocab.status)) {
          s.removedVocab.add(key);
        }
      }
      for (const key of Object.keys(nextVocab.status)) {
        s.removedVocab.delete(key);
      }

      const nextBundle: UserProgressBundle = { ...s.bundle, vocab: nextVocab };
      s.bundle = nextBundle;
      s.dirty = true;
      s.localRev += 1;
      setBundle(nextBundle);
      setSyncStatus("pending");
      schedulePush();
    },
    [schedulePush],
  );

  const markGrammarTopic = useCallback(
    (topicId: GrammarTopicId) => {
      const s = syncRef.current;
      if (s.bundle.grammar.completed[topicId] !== undefined) {
        return;
      }

      const nextGrammar: GrammarProgress = {
        version: GRAMMAR_PROGRESS_VERSION,
        completed: {
          ...s.bundle.grammar.completed,
          [topicId]: Date.now(),
        },
      };
      const nextBundle: UserProgressBundle = {
        ...s.bundle,
        grammar: nextGrammar,
      };
      s.bundle = nextBundle;
      s.dirty = true;
      s.localRev += 1;
      setBundle(nextBundle);
      setSyncStatus("pending");
      schedulePush(250);
    },
    [schedulePush],
  );

  const resetProgress = useCallback(
    async (scope: "trainer" | "vocab" | "all"): Promise<boolean> => {
      await flushProgress();
      try {
        const response = await fetch("/api/progress", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ scope }),
        });
        const data = (await response.json().catch(() => null)) as {
          ok?: boolean;
          progress?: UserProgressBundle;
        } | null;

        if (!response.ok || !data?.ok || !data.progress) {
          return false;
        }

        const s = syncRef.current;
        const nextBundle: UserProgressBundle = {
          trainer: data.progress.trainer,
          vocab: data.progress.vocab,
          grammar: data.progress.grammar,
        };
        s.bundle = nextBundle;
        s.removedVocab.clear();
        s.dirty = false;
        s.localRev += 1;
        setBundle(nextBundle);
        setSyncStatus("saved");
        return true;
      } catch {
        return false;
      }
    },
    [flushProgress],
  );

  const refreshAccount = useCallback(async (): Promise<boolean> => {
    try {
      const response = await fetch("/api/auth/me", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = (await response
        .json()
        .catch(() => null)) as AccountMeResponse | null;

      if (!response.ok || !data?.ok || !data.user || !data.access) {
        return false;
      }

      setUser(data.user);
      setAccess(data.access);
      setPaidUntil(data.paidUntil ?? null);
      setLevelInfo(data.levelInfo ?? getLevelInfo(data.user.xp));
      return true;
    } catch {
      return false;
    }
  }, []);

  const dismissXpGain = useCallback(() => setXpGain(null), []);

  const logout = useCallback(async (): Promise<void> => {
    await flushProgress();
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } catch {
      // Даже при ошибке сети уводим пользователя со страницы кабинета.
    }
    router.replace("/login");
    router.refresh();
  }, [flushProgress, router]);

  const value = useMemo<AccountContextValue>(
    () => ({
      user,
      access,
      levelInfo,
      paidUntil,
      bundle,
      hydrated,
      syncStatus,
      syncError,
      xpGain,
      dismissXpGain,
      updateTrainer,
      updateVocab,
      markGrammarTopic,
      resetProgress,
      refreshAccount,
      flushProgress,
      logout,
    }),
    [
      user,
      access,
      levelInfo,
      paidUntil,
      bundle,
      hydrated,
      syncStatus,
      syncError,
      xpGain,
      dismissXpGain,
      updateTrainer,
      updateVocab,
      markGrammarTopic,
      resetProgress,
      refreshAccount,
      flushProgress,
      logout,
    ],
  );

  return (
    <AccountContext.Provider value={value}>{children}</AccountContext.Provider>
  );
}
