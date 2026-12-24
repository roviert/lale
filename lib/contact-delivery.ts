import { mkdir, appendFile } from "node:fs/promises";
import path from "node:path";

import {
  getContactTopicLabel,
  type ContactData,
} from "@/lib/contact";

export type ContactDeliveryMode = "resend" | "webhook" | "outbox";

export class ContactDeliveryError extends Error {
  readonly code: "NOT_CONFIGURED" | "UPSTREAM_ERROR" | "STORAGE_ERROR";

  constructor(
    code: "NOT_CONFIGURED" | "UPSTREAM_ERROR" | "STORAGE_ERROR",
    message: string,
  ) {
    super(message);
    this.name = "ContactDeliveryError";
    this.code = code;
  }
}

const DELIVERY_TIMEOUT_MS = 8_000;

interface ResendConfig {
  apiKey: string;
  to: string;
  from: string;
}

function readResendConfig(): ResendConfig | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const to = process.env.CONTACT_TO_EMAIL?.trim();
  const from = process.env.CONTACT_FROM_EMAIL?.trim();

  if (!apiKey || !to || !from) {
    return null;
  }

  return { apiKey, to, from };
}

function buildEmailContent(data: ContactData): {
  subject: string;
  text: string;
} {
  const topicLabel = getContactTopicLabel(data.topic);

  return {
    subject: `[Lale] ${topicLabel} — ${data.name}`,
    text: [
      "Новое сообщение с сайта Lale",
      "",
      `Имя: ${data.name}`,
      `Почта: ${data.email}`,
      `Тема: ${topicLabel}`,
      "",
      "Сообщение:",
      data.message,
    ].join("\n"),
  };
}

async function deliverViaResend(
  data: ContactData,
  config: ResendConfig,
): Promise<ContactDeliveryMode> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DELIVERY_TIMEOUT_MS);
  const { subject, text } = buildEmailContent(data);

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [config.to],
        reply_to: data.email,
        subject,
        text,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      console.error(`[contact] Resend ответил статусом ${response.status}`);
      throw new ContactDeliveryError(
        "UPSTREAM_ERROR",
        "Почтовый сервис не принял сообщение.",
      );
    }

    return "resend";
  } catch (error) {
    if (error instanceof ContactDeliveryError) {
      throw error;
    }

    console.error(
      `[contact] Resend недоступен: ${error instanceof Error ? error.name : "unknown"}`,
    );
    throw new ContactDeliveryError(
      "UPSTREAM_ERROR",
      "Не удалось связаться с почтовым сервисом.",
    );
  } finally {
    clearTimeout(timeout);
  }
}

async function deliverViaWebhook(
  data: ContactData,
  now: number,
): Promise<ContactDeliveryMode> {
  const url = process.env.CONTACT_WEBHOOK_URL?.trim();

  if (!url) {
    throw new ContactDeliveryError("NOT_CONFIGURED", "Webhook не настроен.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DELIVERY_TIMEOUT_MS);
  const secret = process.env.CONTACT_WEBHOOK_SECRET?.trim();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (secret) {
    headers["X-Webhook-Secret"] = secret;
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        type: "contact.submitted",
        submittedAt: new Date(now).toISOString(),
        data: {
          name: data.name,
          email: data.email,
          topic: data.topic,
          topicLabel: getContactTopicLabel(data.topic),
          message: data.message,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      console.error(`[contact] Webhook ответил статусом ${response.status}`);
      throw new ContactDeliveryError(
        "UPSTREAM_ERROR",
        "Webhook не принял сообщение.",
      );
    }

    return "webhook";
  } catch (error) {
    if (error instanceof ContactDeliveryError) {
      throw error;
    }

    console.error(
      `[contact] Webhook недоступен: ${error instanceof Error ? error.name : "unknown"}`,
    );
    throw new ContactDeliveryError(
      "UPSTREAM_ERROR",
      "Не удалось связаться с обработчиком сообщений.",
    );
  } finally {
    clearTimeout(timeout);
  }
}

async function deliverToOutbox(
  data: ContactData,
  now: number,
): Promise<ContactDeliveryMode> {
  const directory =
    process.env.CONTACT_OUTBOX_DIR?.trim() ||
    path.join(process.cwd(), ".data");
  const filePath = path.join(directory, "contact-outbox.jsonl");

  try {
    await mkdir(directory, { recursive: true });
    await appendFile(
      filePath,
      `${JSON.stringify({
        id: crypto.randomUUID(),
        receivedAt: new Date(now).toISOString(),
        name: data.name,
        email: data.email,
        topic: data.topic,
        topicLabel: getContactTopicLabel(data.topic),
        message: data.message,
      })}\n`,
      { encoding: "utf8", mode: 0o600 },
    );

    return "outbox";
  } catch (error) {
    console.error(
      `[contact] Не удалось записать outbox: ${error instanceof Error ? error.name : "unknown"}`,
    );
    throw new ContactDeliveryError(
      "STORAGE_ERROR",
      "Не удалось сохранить сообщение.",
    );
  }
}

/**
 * Порядок доставки:
 * 1. Resend, если заданы все три переменные;
 * 2. webhook, если задан CONTACT_WEBHOOK_URL;
 * 3. локальный JSONL-outbox (для VPS/Docker и разработки);
 * 4. на Vercel без настроенного транспорта — явная ошибка NOT_CONFIGURED.
 */
export async function deliverContact(
  data: ContactData,
  now: number,
): Promise<ContactDeliveryMode> {
  const resend = readResendConfig();

  if (resend) {
    return deliverViaResend(data, resend);
  }

  if (process.env.CONTACT_WEBHOOK_URL?.trim()) {
    return deliverViaWebhook(data, now);
  }

  if (process.env.VERCEL === "1") {
    throw new ContactDeliveryError(
      "NOT_CONFIGURED",
      "Доставка формы на Vercel не настроена.",
    );
  }

  return deliverToOutbox(data, now);
}
