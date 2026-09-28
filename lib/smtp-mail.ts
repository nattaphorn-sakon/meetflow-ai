import nodemailer from "nodemailer";

import { HttpError } from "@/lib/http";

const SMTP_KEYS = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "SMTP_FROM"] as const;

function missingSmtpKeys(): string[] {
  return SMTP_KEYS.filter((name) => !process.env[name]?.trim());
}

function requiredEnv(name: (typeof SMTP_KEYS)[number]): string {
  const value = process.env[name]?.trim() ?? "";
  if (!value) {
    const missing = missingSmtpKeys();
    throw new HttpError(
      503,
      `Email is not configured. Add ${missing.join(", ")} to .env.local.`
    );
  }
  return value;
}

export function assertSmtpConfigured() {
  const missing = missingSmtpKeys();
  if (missing.length) {
    throw new HttpError(
      503,
      `Email is not configured. Add ${missing.join(", ")} to .env.local.`
    );
  }
}

export async function sendSmtpMail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  const host = requiredEnv("SMTP_HOST");
  const user = requiredEnv("SMTP_USER");
  const pass = requiredEnv("SMTP_PASS");
  const from = requiredEnv("SMTP_FROM");
  const port = Number(process.env.SMTP_PORT || 587);
  if (!Number.isInteger(port) || port <= 0) {
    throw new HttpError(503, "SMTP_PORT is invalid.");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  try {
    await transporter.sendMail({
      from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
  } catch (error) {
    console.error("[MAIL] password reset send failed");
    console.error(error);
    throw new HttpError(502, "Unable to send the reset email. Check the SMTP settings.");
  }
}
