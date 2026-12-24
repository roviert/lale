import { spawn } from "node:child_process";
import { cpSync, existsSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const standaloneDir = path.join(projectRoot, ".next", "standalone");
const serverFile = path.join(standaloneDir, "server.js");

if (!existsSync(serverFile)) {
  console.error(
    "Сборка не найдена. Сначала выполните: npm run build",
  );
  process.exit(1);
}

function syncDirectory(source, destination) {
  rmSync(destination, { recursive: true, force: true });
  cpSync(source, destination, { recursive: true });
}

// Standalone-сервер Next.js не копирует статику и public автоматически.
syncDirectory(
  path.join(projectRoot, "public"),
  path.join(standaloneDir, "public"),
);
syncDirectory(
  path.join(projectRoot, ".next", "static"),
  path.join(standaloneDir, ".next", "static"),
);

const port = process.env.PORT ?? "3000";
// Не используем ambient HOSTNAME (в Docker это id контейнера, в Git Bash — имя ПК).
const hostname = process.env.HOST ?? "0.0.0.0";
const outboxDir = process.env.CONTACT_OUTBOX_DIR?.trim() || ".data";

const child = spawn(process.execPath, [serverFile], {
  cwd: standaloneDir,
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: "production",
    PORT: port,
    HOSTNAME: hostname,
    // Standalone-сервер работает из .next/standalone, поэтому относительный путь
    // к outbox разрешаем от корня проекта, чтобы он совпадал с `npm run dev`.
    CONTACT_OUTBOX_DIR: path.isAbsolute(outboxDir)
      ? outboxDir
      : path.resolve(projectRoot, outboxDir),
  },
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
