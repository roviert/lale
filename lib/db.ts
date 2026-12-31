import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { Pool } from "pg";

export type SqlParam = string | number | bigint | null;

declare global {
  var __lalePgPool: Pool | undefined;
  var __laleSqliteDb: DatabaseSync | undefined;
  var __laleSqlitePath: string | undefined;
  var __laleSchemaReadyKey: string | undefined;
}

export function getPostgresUrl(): string | null {
  const url = process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim();
  return url ? url : null;
}

/**
 * Доступность БД:
 * - с DATABASE_URL (Postgres: Vercel Postgres, Neon, Supabase) — всегда да;
 * - локально и в Docker — SQLite-файл из SQLITE_PATH (по умолчанию .data/lale.sqlite);
 * - на Vercel без DATABASE_URL — false, чтобы не терять аккаунты в эфемерной ФС.
 */
export function isDatabaseConfigured(): boolean {
  if (getPostgresUrl()) {
    return true;
  }

  if (process.env.VERCEL === "1" && process.env.LALE_ALLOW_SQLITE_ON_VERCEL !== "1") {
    return false;
  }

  return true;
}

export function getDatabaseKind(): "postgres" | "sqlite" {
  return getPostgresUrl() ? "postgres" : "sqlite";
}

export function getSqliteFilePath(): string {
  const custom = process.env.SQLITE_PATH?.trim();
  if (custom) {
    if (custom === ":memory:") {
      return custom;
    }
    return path.isAbsolute(custom)
      ? custom
      : path.resolve(/*turbopackIgnore: true*/ process.cwd(), custom);
  }

  return path.resolve(process.cwd(), ".data", "lale.sqlite");
}

function normalizeParam(value: unknown): SqlParam {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "bigint") {
    return value;
  }
  if (value instanceof Date) {
    return value.getTime();
  }
  throw new Error(`Неподдерживаемый параметр SQL: ${typeof value}`);
}

/** Переводит $1, $2 → ? с правильным порядком значений (поддерживает повторы и перестановки). */
function convertPostgresSqlForSqlite(
  sql: string,
  params: unknown[],
): { text: string; values: SqlParam[] } {
  const values: SqlParam[] = [];
  const text = sql.replace(/\$(\d+)/g, (_match, indexText: string) => {
    const index = Number(indexText) - 1;
    values.push(normalizeParam(params[index]));
    return "?";
  });

  return { text, values };
}

function getPool(): Pool {
  if (!globalThis.__lalePgPool) {
    const rawUrl = getPostgresUrl();
    if (!rawUrl) {
      throw new Error("DATABASE_URL не задан");
    }

    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase();
    const isLocalHost =
      host === "localhost" || host === "127.0.0.1" || host === "::1";
    const sslDisabled =
      process.env.DATABASE_SSL === "0" ||
      url.searchParams.get("sslmode") === "disable" ||
      isLocalHost;

    // Убираем sslmode, чтобы явная настройка ssl не перезаписывалась драйвером pg.
    url.searchParams.delete("sslmode");
    url.searchParams.delete("channel_binding");

    const ssl =
      sslDisabled || process.env.DATABASE_SSL === "disable"
        ? undefined
        : {
            rejectUnauthorized: process.env.DATABASE_SSL === "strict",
          };

    globalThis.__lalePgPool = new Pool({
      connectionString: url.toString(),
      ssl,
      max: Number(process.env.DATABASE_POOL_MAX ?? 5) || 5,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
    });
  }

  return globalThis.__lalePgPool;
}

function getSqlite(): DatabaseSync {
  const dbPath = getSqliteFilePath();

  if (!globalThis.__laleSqliteDb || globalThis.__laleSqlitePath !== dbPath) {
    globalThis.__laleSqliteDb?.close();

    if (dbPath !== ":memory:") {
      mkdirSync(path.dirname(dbPath), { recursive: true });
    }

    const db = new DatabaseSync(dbPath);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA busy_timeout = 5000;");
    db.exec("PRAGMA foreign_keys = ON;");
    globalThis.__laleSqliteDb = db;
    globalThis.__laleSqlitePath = dbPath;
    globalThis.__laleSchemaReadyKey = undefined;
  }

  return globalThis.__laleSqliteDb;
}

const SCHEMA_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    trial_ends_at BIGINT NOT NULL,
    xp BIGINT NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at BIGINT NOT NULL,
    created_at BIGINT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at)`,
  `CREATE TABLE IF NOT EXISTS user_progress (
    user_id TEXT PRIMARY KEY,
    trainer_json TEXT NOT NULL,
    vocab_json TEXT NOT NULL,
    grammar_json TEXT NOT NULL,
    imported_local INTEGER NOT NULL DEFAULT 0,
    version BIGINT NOT NULL DEFAULT 1,
    updated_at BIGINT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS xp_events (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    source TEXT NOT NULL,
    dedupe_key TEXT,
    amount INTEGER NOT NULL,
    created_at BIGINT NOT NULL,
    UNIQUE(user_id, source, dedupe_key),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_xp_events_user_created ON xp_events(user_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS subscriptions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    payment_id TEXT,
    provider TEXT NOT NULL,
    status TEXT NOT NULL,
    starts_at BIGINT NOT NULL,
    expires_at BIGINT NOT NULL,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_subscriptions_user_status ON subscriptions(user_id, status, expires_at)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_payment_id ON subscriptions(payment_id) WHERE payment_id IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    provider TEXT NOT NULL,
    amount INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'UZS',
    status TEXT NOT NULL,
    external_id TEXT,
    external_state INTEGER,
    provider_time BIGINT,
    perform_time BIGINT,
    cancel_time BIGINT,
    reason INTEGER,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL,
    paid_at BIGINT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_provider_external ON payments(provider, external_id) WHERE external_id IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS idx_payments_user_created ON payments(user_id, created_at)`,
];

async function ensureSchema(): Promise<void> {
  const kind = getDatabaseKind();
  const key = kind === "postgres" ? "postgres" : `sqlite:${getSqliteFilePath()}`;

  if (globalThis.__laleSchemaReadyKey === key) {
    return;
  }

  if (kind === "postgres") {
    const pool = getPool();
    for (const statement of SCHEMA_STATEMENTS) {
      await pool.query(statement);
    }
  } else {
    const db = getSqlite();
    for (const statement of SCHEMA_STATEMENTS) {
      db.exec(statement);
    }
  }

  globalThis.__laleSchemaReadyKey = key;
}

/** Выполняет SQL-запрос и возвращает строки (работает и для RETURNING). */
export async function dbQuery<Row>(
  sql: string,
  params: readonly unknown[] = [],
): Promise<Row[]> {
  await ensureSchema();

  if (getPostgresUrl()) {
    const pool = getPool();
    const result = await pool.query(sql, params.map(normalizeParam));
    return (result.rows ?? []) as Row[];
  }

  const { text, values } = convertPostgresSqlForSqlite(sql, [...params]);
  const db = getSqlite();
  const rows = db.prepare(text).all(...values);
  return rows as unknown as Row[];
}

/** Выполняет SQL без необходимости в возвращаемых строках. */
export async function dbExecute(
  sql: string,
  params: readonly unknown[] = [],
): Promise<void> {
  await ensureSchema();

  if (getPostgresUrl()) {
    const pool = getPool();
    await pool.query(sql, params.map(normalizeParam));
    return;
  }

  const { text, values } = convertPostgresSqlForSqlite(sql, [...params]);
  getSqlite().prepare(text).run(...values);
}

export function isUniqueViolation(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  if (code === "23505") {
    return true;
  }
  if (typeof code === "string" && code.startsWith("ERR_SQLITE_ERROR")) {
    return /UNIQUE constraint failed/i.test(
      error instanceof Error ? error.message : String(error),
    );
  }
  return /UNIQUE constraint failed/i.test(
    error instanceof Error ? error.message : String(error),
  );
}
