import { createHash, randomBytes, randomUUID } from "node:crypto";

import bcrypt from "bcryptjs";

import { SESSION_DURATION_MS } from "@/lib/auth-shared";
import type { PublicUser } from "@/lib/auth-shared";
import {
  dbExecute,
  dbQuery,
  isUniqueViolation,
} from "@/lib/db";
import {
  createEmptyGrammarProgress,
  sanitizeGrammarProgress,
} from "@/lib/grammarTopics";
import { dateKey } from "@/lib/date";
import {
  createInitialState,
  getReviewsToday,
  sanitizeTrainerState,
} from "@/lib/srs";
import type { UserProgressBundle } from "@/lib/progress-types";
import { computeTrialEndsAt } from "@/lib/subscription";
import {
  createEmptyVocabProgress,
  sanitizeVocabProgress,
} from "@/lib/vocab";
import {
  DAILY_REVIEW_XP_CAP,
  MAX_REVIEW_DELTA_PER_SYNC,
  XP_DAILY_GOAL_BONUS,
  XP_DAILY_LOGIN_BONUS,
  XP_GRAMMAR_TOPIC,
  XP_NEW_LEARNED_CARD,
  XP_PER_RATING,
  XP_VOCAB_LEARNED,
  getLevelInfo,
  mergeGrammarProgress,
  mergeTrainerStates,
  mergeVocabProgress,
  type LevelInfo,
} from "@/lib/xp";

const BCRYPT_ROUNDS = 10;

export class EmailAlreadyExistsError extends Error {
  constructor() {
    super("Пользователь с таким e-mail уже зарегистрирован");
    this.name = "EmailAlreadyExistsError";
  }
}

export interface StoredUser extends PublicUser {
  passwordHash: string;
}

export type { UserProgressBundle } from "@/lib/progress-types";

interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: string;
  trial_ends_at: number | string;
  xp: number | string;
  created_at: number | string;
}

function toNumber(value: number | string): number {
  return typeof value === "number" ? value : Number(value);
}

function mapPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role === "admin" ? "admin" : "user",
    xp: toNumber(row.xp),
    trialEndsAt: toNumber(row.trial_ends_at),
    createdAt: toNumber(row.created_at),
  };
}

function mapStoredUser(row: UserRow): StoredUser {
  return {
    ...mapPublicUser(row),
    passwordHash: row.password_hash,
  };
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function findStoredUserByEmail(
  email: string,
): Promise<StoredUser | null> {
  const rows = await dbQuery<UserRow>(
    "SELECT id, email, name, password_hash, role, trial_ends_at, xp, created_at FROM users WHERE email = $1 LIMIT 1",
    [normalizeEmail(email)],
  );
  const row = rows[0];
  return row ? mapStoredUser(row) : null;
}

export async function findUserById(id: string): Promise<PublicUser | null> {
  const rows = await dbQuery<UserRow>(
    "SELECT id, email, name, password_hash, role, trial_ends_at, xp, created_at FROM users WHERE id = $1 LIMIT 1",
    [id],
  );
  const row = rows[0];
  return row ? mapPublicUser(row) : null;
}

export async function findStoredUserById(id: string): Promise<StoredUser | null> {
  const rows = await dbQuery<UserRow>(
    "SELECT id, email, name, password_hash, role, trial_ends_at, xp, created_at FROM users WHERE id = $1 LIMIT 1",
    [id],
  );
  const row = rows[0];
  return row ? mapStoredUser(row) : null;
}

export async function createUser(input: {
  email: string;
  name: string;
  passwordHash: string;
  now?: number;
}): Promise<PublicUser> {
  const now = input.now ?? Date.now();
  const email = normalizeEmail(input.email);
  const existing = await findStoredUserByEmail(email);

  if (existing) {
    throw new EmailAlreadyExistsError();
  }

  const id = randomUUID();
  const trialEndsAt = computeTrialEndsAt(now);

  try {
    await dbExecute(
      `INSERT INTO users (id, email, name, password_hash, role, trial_ends_at, xp, created_at, updated_at)
       VALUES ($1, $2, $3, $4, 'user', $5, 0, $6, $6)`,
      [id, email, input.name.trim(), input.passwordHash, trialEndsAt, now],
    );
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new EmailAlreadyExistsError();
    }
    throw error;
  }

  const initial: UserProgressBundle = {
    trainer: createInitialState(),
    vocab: createEmptyVocabProgress(),
    grammar: createEmptyGrammarProgress(),
  };

  await dbExecute(
    `INSERT INTO user_progress (user_id, trainer_json, vocab_json, grammar_json, imported_local, version, updated_at)
     VALUES ($1, $2, $3, $4, 0, 1, $5)`,
    [id, JSON.stringify(initial.trainer), JSON.stringify(initial.vocab), JSON.stringify(initial.grammar), now],
  );

  const user = await findUserById(id);
  if (!user) {
    throw new Error("Не удалось прочитать созданного пользователя");
  }
  return user;
}

export async function updateUserName(
  userId: string,
  name: string,
): Promise<PublicUser | null> {
  await dbExecute("UPDATE users SET name = $1, updated_at = $2 WHERE id = $3", [
    name.trim(),
    Date.now(),
    userId,
  ]);
  return findUserById(userId);
}

export async function updateUserPasswordHash(
  userId: string,
  passwordHash: string,
): Promise<void> {
  await dbExecute(
    "UPDATE users SET password_hash = $1, updated_at = $2 WHERE id = $3",
    [passwordHash, Date.now(), userId],
  );
}

export async function createSession(
  userId: string,
  now = Date.now(),
): Promise<{ token: string; expiresAt: number }> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  const expiresAt = now + SESSION_DURATION_MS;

  await dbExecute(
    "DELETE FROM sessions WHERE expires_at <= $1",
    [now],
  );

  await dbExecute(
    "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES ($1, $2, $3, $4)",
    [tokenHash, userId, expiresAt, now],
  );

  return { token, expiresAt };
}

export async function getUserBySessionToken(
  token: string,
  now = Date.now(),
): Promise<{ user: PublicUser; expiresAt: number } | null> {
  if (!token || token.length > 200) {
    return null;
  }

  const tokenHash = hashSessionToken(token);
  const rows = await dbQuery<
    UserRow & { session_expires_at: number | string }
  >(
    `SELECT u.id, u.email, u.name, u.password_hash, u.role, u.trial_ends_at, u.xp, u.created_at,
            s.expires_at AS session_expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1
     LIMIT 1`,
    [tokenHash],
  );

  const row = rows[0];
  if (!row) {
    return null;
  }

  const expiresAt = toNumber(row.session_expires_at);
  if (expiresAt <= now) {
    await dbExecute("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
    return null;
  }

  return { user: mapPublicUser(row), expiresAt };
}

export async function deleteSession(token: string): Promise<void> {
  if (!token) {
    return;
  }
  await dbExecute("DELETE FROM sessions WHERE token_hash = $1", [
    hashSessionToken(token),
  ]);
}

export async function deleteSessionsForUser(
  userId: string,
  exceptToken?: string,
): Promise<void> {
  if (exceptToken) {
    await dbExecute(
      "DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2",
      [userId, hashSessionToken(exceptToken)],
    );
  } else {
    await dbExecute("DELETE FROM sessions WHERE user_id = $1", [userId]);
  }
}

interface ProgressRow {
  trainer_json: string;
  vocab_json: string;
  grammar_json: string;
}

export async function loadProgress(userId: string): Promise<UserProgressBundle> {
  const rows = await dbQuery<ProgressRow>(
    "SELECT trainer_json, vocab_json, grammar_json FROM user_progress WHERE user_id = $1 LIMIT 1",
    [userId],
  );
  const row = rows[0];

  if (!row) {
    return {
      trainer: createInitialState(),
      vocab: createEmptyVocabProgress(),
      grammar: createEmptyGrammarProgress(),
    };
  }

  let trainerRaw: unknown = null;
  let vocabRaw: unknown = null;
  let grammarRaw: unknown = null;

  try {
    trainerRaw = JSON.parse(row.trainer_json);
  } catch {
    trainerRaw = null;
  }
  try {
    vocabRaw = JSON.parse(row.vocab_json);
  } catch {
    vocabRaw = null;
  }
  try {
    grammarRaw = JSON.parse(row.grammar_json);
  } catch {
    grammarRaw = null;
  }

  return {
    trainer: sanitizeTrainerState(trainerRaw) ?? createInitialState(),
    vocab: sanitizeVocabProgress(vocabRaw) ?? createEmptyVocabProgress(),
    grammar: sanitizeGrammarProgress(grammarRaw),
  };
}

interface XpInsertRow {
  id: string;
  source: string;
  dedupeKey: string;
  amount: number;
}

function startOfLocalDay(now: number): number {
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

async function insertXpEvents(
  userId: string,
  events: readonly XpInsertRow[],
  now: number,
): Promise<number> {
  let awarded = 0;
  const chunkSize = 80;

  for (let offset = 0; offset < events.length; offset += chunkSize) {
    const chunk = events.slice(offset, offset + chunkSize);
    if (chunk.length === 0) {
      continue;
    }

    // Вставляем каждую пачку отдельно с уникальными номерами параметров.
    const params: unknown[] = [];
    const tuples = chunk
      .map((event, index) => {
        const base = index * 6 + 1;
        params.push(
          event.id,
          userId,
          event.source,
          event.dedupeKey,
          event.amount,
          now,
        );
        return `($${base}, $${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5})`;
      })
      .join(", ");

    const inserted = await dbQuery<{ amount: number | string }>(
      `INSERT INTO xp_events (id, user_id, source, dedupe_key, amount, created_at)
       VALUES ${tuples}
       ON CONFLICT(user_id, source, dedupe_key) DO NOTHING
       RETURNING amount`,
      params,
    );

    for (const row of inserted) {
      awarded += toNumber(row.amount);
    }
  }

  return awarded;
}

export interface ProgressSyncResult {
  progress: UserProgressBundle;
  xp: number;
  awardedXp: number;
  levelInfo: LevelInfo;
}

/**
 * Сохраняет объединённый прогресс пользователя и начисляет XP на сервере.
 * Каждый источник XP имеет уникальный dedupe_key (review:{cardId}:{номер повторения},
 * vocab-learned:{id}, grammar-topic:{id}, daily-goal:{дата}, daily-login:{дата}),
 * поэтому повторная синхронизация и импорт localStorage никогда не накручивают XP.
 */
export async function syncProgressAndAwardXp(
  userId: string,
  input: {
    trainer?: unknown;
    vocab?: unknown;
    grammar?: unknown;
    removedVocabIds?: unknown;
  },
  options: { now?: number; allowXp?: boolean } = {},
): Promise<ProgressSyncResult> {
  const now = options.now ?? Date.now();
  const allowXp = options.allowXp ?? true;

  const incomingTrainer =
    sanitizeTrainerState(input.trainer) ?? createInitialState();
  const incomingVocab =
    sanitizeVocabProgress(input.vocab) ?? createEmptyVocabProgress();
  const incomingGrammar = sanitizeGrammarProgress(input.grammar);

  const removedVocabKeys = new Set<string>();
  if (Array.isArray(input.removedVocabIds)) {
    for (const rawId of input.removedVocabIds.slice(0, 600)) {
      if (
        (typeof rawId === "string" || typeof rawId === "number") &&
        String(rawId).trim().length > 0
      ) {
        removedVocabKeys.add(String(rawId));
      }
    }
  }

  const stored = await loadProgress(userId);

  const mergedVocab = mergeVocabProgress(stored.vocab, incomingVocab);
  for (const key of removedVocabKeys) {
    delete mergedVocab.status[key];
  }

  const merged: UserProgressBundle = {
    trainer: mergeTrainerStates(stored.trainer, incomingTrainer),
    vocab: mergedVocab,
    grammar: mergeGrammarProgress(stored.grammar, incomingGrammar),
  };

  let awardedXp = 0;

  if (allowXp) {
    const reviewEvents: XpInsertRow[] = [];
    const bonusEvents: XpInsertRow[] = [];

    for (const [cardId, card] of Object.entries(merged.trainer.progress)) {
      const prev = stored.trainer.progress[cardId];
      const prevReviews = prev?.reviews ?? 0;
      const delta = Math.min(
        Math.max(0, card.reviews - prevReviews),
        MAX_REVIEW_DELTA_PER_SYNC,
      );

      if (delta > 0) {
        if (delta === 1) {
          reviewEvents.push({
            id: randomUUID(),
            source: "review",
            dedupeKey: `review:${cardId}:${prevReviews + 1}`,
            amount: XP_PER_RATING[card.lastRating],
          });
        } else {
          const knownDelta = Math.max(
            0,
            Math.min(delta, card.knownCount - (prev?.knownCount ?? 0)),
          );

          for (let index = 0; index < delta; index += 1) {
            reviewEvents.push({
              id: randomUUID(),
              source: "review",
              dedupeKey: `review:${cardId}:${prevReviews + index + 1}`,
              amount:
                index < knownDelta ? XP_PER_RATING.know : XP_PER_RATING.hard,
            });
          }
        }
      }

      if (card.repetitions >= 1 && (!prev || prev.repetitions === 0)) {
        bonusEvents.push({
          id: randomUUID(),
          source: "card",
          dedupeKey: `card-learned:${cardId}`,
          amount: XP_NEW_LEARNED_CARD,
        });
      }
    }

    for (const [wordId, status] of Object.entries(merged.vocab.status)) {
      if (status === "learned") {
        bonusEvents.push({
          id: randomUUID(),
          source: "vocab",
          dedupeKey: `vocab-learned:${wordId}`,
          amount: XP_VOCAB_LEARNED,
        });
      }
    }

    for (const topicId of Object.keys(merged.grammar.completed)) {
      bonusEvents.push({
        id: randomUUID(),
        source: "grammar",
        dedupeKey: `grammar-topic:${topicId}`,
        amount: XP_GRAMMAR_TOPIC,
      });
    }

    if (getReviewsToday(merged.trainer, now) >= merged.trainer.dailyGoal) {
      bonusEvents.push({
        id: randomUUID(),
        source: "daily-goal",
        dedupeKey: `daily-goal:${dateKey(now)}`,
        amount: XP_DAILY_GOAL_BONUS,
      });
    }

    // Дневной лимит на XP за повторения — защита от бесконечной накрутки.
    const sumRows = await dbQuery<{ total: number | string }>(
      "SELECT COALESCE(SUM(amount), 0) AS total FROM xp_events WHERE user_id = $1 AND source = 'review' AND created_at >= $2",
      [userId, startOfLocalDay(now)],
    );
    let reviewBudget = Math.max(
      0,
      DAILY_REVIEW_XP_CAP - toNumber(sumRows[0]?.total ?? 0),
    );

    const allowedReviewEvents: XpInsertRow[] = [];
    for (const event of reviewEvents) {
      if (event.amount <= reviewBudget) {
        allowedReviewEvents.push(event);
        reviewBudget -= event.amount;
      }
    }

    awardedXp = await insertXpEvents(
      userId,
      [...allowedReviewEvents, ...bonusEvents],
      now,
    );
  }

  await dbExecute(
    `INSERT INTO user_progress (user_id, trainer_json, vocab_json, grammar_json, imported_local, version, updated_at)
     VALUES ($1, $2, $3, $4, 1, 1, $5)
     ON CONFLICT(user_id) DO UPDATE SET
       trainer_json = excluded.trainer_json,
       vocab_json = excluded.vocab_json,
       grammar_json = excluded.grammar_json,
       imported_local = 1,
       version = user_progress.version + 1,
       updated_at = excluded.updated_at`,
    [
      userId,
      JSON.stringify(merged.trainer),
      JSON.stringify(merged.vocab),
      JSON.stringify(merged.grammar),
      now,
    ],
  );

  if (awardedXp > 0) {
    await dbExecute("UPDATE users SET xp = xp + $1, updated_at = $2 WHERE id = $3", [
      awardedXp,
      now,
      userId,
    ]);
  }

  const updatedUser = await findUserById(userId);
  const xp = updatedUser?.xp ?? 0;

  return {
    progress: merged,
    xp,
    awardedXp,
    levelInfo: getLevelInfo(xp),
  };
}

export async function awardDailyLoginXp(
  userId: string,
  now = Date.now(),
): Promise<{ xp: number; awardedXp: number }> {
  const inserted = await insertXpEvents(
    userId,
    [
      {
        id: randomUUID(),
        source: "daily-login",
        dedupeKey: `daily-login:${dateKey(now)}`,
        amount: XP_DAILY_LOGIN_BONUS,
      },
    ],
    now,
  );

  if (inserted > 0) {
    await dbExecute("UPDATE users SET xp = xp + $1, updated_at = $2 WHERE id = $3", [
      inserted,
      now,
      userId,
    ]);
  }

  const user = await findUserById(userId);
  return { xp: user?.xp ?? 0, awardedXp: inserted };
}

export async function resetUserProgress(
  userId: string,
  scope: "trainer" | "vocab" | "all",
): Promise<UserProgressBundle> {
  const current = await loadProgress(userId);
  const now = Date.now();

  const next: UserProgressBundle = {
    trainer:
      scope === "trainer" || scope === "all"
        ? createInitialState(current.trainer.dailyGoal)
        : current.trainer,
    vocab: scope === "vocab" || scope === "all" ? createEmptyVocabProgress() : current.vocab,
    grammar:
      scope === "all" ? createEmptyGrammarProgress() : current.grammar,
  };

  await dbExecute(
    `INSERT INTO user_progress (user_id, trainer_json, vocab_json, grammar_json, imported_local, version, updated_at)
     VALUES ($1, $2, $3, $4, 1, 1, $5)
     ON CONFLICT(user_id) DO UPDATE SET
       trainer_json = excluded.trainer_json,
       vocab_json = excluded.vocab_json,
       grammar_json = excluded.grammar_json,
       updated_at = excluded.updated_at`,
    [
      userId,
      JSON.stringify(next.trainer),
      JSON.stringify(next.vocab),
      JSON.stringify(next.grammar),
      now,
    ],
  );

  return next;
}
