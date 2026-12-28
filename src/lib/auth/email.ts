import nodemailer from "nodemailer";

export interface PasswordResetEmailPayload {
  to: string;
  name: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export type EmailDeliveryResult =
  | { delivered: true }
  | { delivered: false; reason: "smtp_not_configured" | "delivery_failed" };

export interface AuthEmailService {
  sendPasswordResetEmail(
    payload: PasswordResetEmailPayload,
  ): Promise<EmailDeliveryResult>;
}

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  from: string;
}

export function readSmtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const portRaw = process.env.SMTP_PORT?.trim() || "587";
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD?.trim();
  const from = process.env.SMTP_FROM?.trim();

  if (!host || !user || !password || !from) {
    return null;
  }

  const port = Number.parseInt(portRaw, 10);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    return null;
  }

  return {
    host,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    user,
    password,
    from,
  };
}

export function isSmtpConfigured(): boolean {
  return readSmtpConfig() !== null;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildResetEmailHtml({
  name,
  resetUrl,
  expiresInMinutes,
}: PasswordResetEmailPayload): string {
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(resetUrl);

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px;background:#FFFAF8;color:#2A1A20;font-family:system-ui,-apple-system,Segoe UI,sans-serif;">
    <table role="presentation" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E7D3D9;border-radius:16px;padding:32px;">
      <tr>
        <td>
          <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#873D55;">ExplainIt</p>
          <h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:26px;color:#542437;">Reset your password</h1>
          <p style="margin:0 0 16px;line-height:1.6;">Hello ${safeName},</p>
          <p style="margin:0 0 24px;line-height:1.6;">We received a request to reset your ExplainIt password. Use the button below within <strong>${expiresInMinutes} minutes</strong> to choose a new password.</p>
          <p style="margin:0 0 24px;">
            <a href="${safeUrl}" style="display:inline-block;padding:12px 24px;background:#542437;color:#FFFAF8;text-decoration:none;border-radius:10px;font-weight:600;">Reset Password</a>
          </p>
          <p style="margin:0 0 12px;font-size:14px;color:#5A464E;line-height:1.6;">If the button does not work, copy and paste this link into your browser:</p>
          <p style="margin:0 0 24px;font-size:13px;word-break:break-all;color:#542437;">${safeUrl}</p>
          <p style="margin:0;font-size:13px;color:#6D5660;line-height:1.6;">If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export const authEmailService: AuthEmailService = {
  async sendPasswordResetEmail(
    payload: PasswordResetEmailPayload,
  ): Promise<EmailDeliveryResult> {
    const config = readSmtpConfig();

    if (!config) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          "[auth-email] SMTP is not configured; password reset email was not sent.",
        );
      }
      return { delivered: false, reason: "smtp_not_configured" };
    }

    try {
      const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: {
          user: config.user,
          pass: config.password,
        },
      });

      await transporter.sendMail({
        from: config.from,
        to: payload.to,
        subject: "Reset your ExplainIt password",
        text: [
          `Hello ${payload.name},`,
          "",
          `We received a request to reset your ExplainIt password. This link expires in ${payload.expiresInMinutes} minutes:`,
          payload.resetUrl,
          "",
          "If you did not request this, you can safely ignore this email.",
        ].join("\n"),
        html: buildResetEmailHtml(payload),
      });

      return { delivered: true };
    } catch (error) {
      console.error(
        "[auth-email] Failed to send password reset email:",
        error instanceof Error ? error.message : "unknown_error",
      );
      return { delivered: false, reason: "delivery_failed" };
    }
  },
};
