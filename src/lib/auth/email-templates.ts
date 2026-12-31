export interface RenderedEmailTemplate {
  subject: string;
  text: string;
  html: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderEditorialLayout({
  eyebrow,
  heading,
  bodyHtml,
  ctaLabel,
  ctaUrl,
  fallbackHtml,
  footerNote,
}: {
  eyebrow: string;
  heading: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  fallbackHtml?: string;
  footerNote: string;
}): string {
  const safeEyebrow = escapeHtml(eyebrow);
  const safeHeading = escapeHtml(heading);
  const safeCtaLabel = escapeHtml(ctaLabel);
  const safeCtaUrl = escapeHtml(ctaUrl);
  const safeFooter = escapeHtml(footerNote);

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px 16px;background:#FFFAF8;color:#2A1A20;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;">
    <table role="presentation" style="width:100%;max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E7D3D9;border-radius:16px;padding:36px 32px;">
      <tr>
        <td>
          <p style="margin:0 0 8px;font-size:11px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:#873D55;">${safeEyebrow}</p>
          <h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:#542437;">${safeHeading}</h1>
          ${bodyHtml}
          <p style="margin:24px 0;">
            <a href="${safeCtaUrl}" style="display:inline-block;padding:12px 24px;background:#542437;color:#FFFAF8;text-decoration:none;border-radius:10px;font-size:15px;font-weight:600;">${safeCtaLabel}</a>
          </p>
          ${fallbackHtml ?? ""}
          <hr style="border:none;border-top:1px solid #F1D5DC;margin:24px 0 16px;" />
          <p style="margin:0;font-size:13px;color:#6D5660;line-height:1.6;">${safeFooter}</p>
          <p style="margin:10px 0 0;font-size:12px;color:#8E7580;">Don&apos;t just learn it. Explain it.</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildVerificationEmailTemplate({
  name,
  verifyUrl,
  expiresInMinutes,
}: {
  name: string;
  verifyUrl: string;
  expiresInMinutes: number;
}): RenderedEmailTemplate {
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(verifyUrl);

  return {
    subject: "Verify your ExplainIt email address",
    text: [
      `Hello ${name},`,
      "",
      "Welcome to ExplainIt! Please verify your email address to activate your account.",
      `This single-use link expires in ${expiresInMinutes} minutes:`,
      verifyUrl,
      "",
      "If you did not create an ExplainIt account, you can safely ignore this email.",
    ].join("\n"),
    html: renderEditorialLayout({
      eyebrow: "ExplainIt · Account Verification",
      heading: "Verify your email address",
      bodyHtml: `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Hello ${safeName},</p>
        <p style="margin:0 0 6px;font-size:15px;line-height:1.6;">Welcome to ExplainIt. Confirm your email address below to activate your account and start learning. This single-use link expires in <strong>${expiresInMinutes} minutes</strong>.</p>
      `,
      ctaLabel: "Verify Email Address",
      ctaUrl: verifyUrl,
      fallbackHtml: `
        <p style="margin:0 0 8px;font-size:13px;color:#5A464E;line-height:1.6;">If the button does not work, copy and paste this link into your browser:</p>
        <p style="margin:0;font-size:12px;word-break:break-all;color:#542437;background:#FFFAF8;border:1px solid #F1D5DC;border-radius:8px;padding:10px 12px;">${safeUrl}</p>
      `,
      footerNote:
        "If you did not create an ExplainIt account, you can safely ignore this email. No action is needed.",
    }),
  };
}

export function buildPasswordResetEmailTemplate({
  name,
  resetUrl,
  expiresInMinutes,
}: {
  name: string;
  resetUrl: string;
  expiresInMinutes: number;
}): RenderedEmailTemplate {
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(resetUrl);

  return {
    subject: "Reset your ExplainIt password",
    text: [
      `Hello ${name},`,
      "",
      `We received a request to reset your ExplainIt password. This single-use link expires in ${expiresInMinutes} minutes:`,
      resetUrl,
      "",
      "If you did not request this, you can safely ignore this email.",
    ].join("\n"),
    html: renderEditorialLayout({
      eyebrow: "ExplainIt · Security",
      heading: "Reset your password",
      bodyHtml: `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Hello ${safeName},</p>
        <p style="margin:0 0 6px;font-size:15px;line-height:1.6;">We received a request to reset your ExplainIt password. Use the button below within <strong>${expiresInMinutes} minutes</strong> to choose a new password. Existing sessions will be signed out once updated.</p>
      `,
      ctaLabel: "Reset Password",
      ctaUrl: resetUrl,
      fallbackHtml: `
        <p style="margin:0 0 8px;font-size:13px;color:#5A464E;line-height:1.6;">If the button does not work, copy and paste this link into your browser:</p>
        <p style="margin:0;font-size:12px;word-break:break-all;color:#542437;background:#FFFAF8;border:1px solid #F1D5DC;border-radius:8px;padding:10px 12px;">${safeUrl}</p>
      `,
      footerNote:
        "If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.",
    }),
  };
}

export function buildVerificationSuccessEmailTemplate({
  name,
  loginUrl,
}: {
  name: string;
  loginUrl: string;
}): RenderedEmailTemplate {
  const safeName = escapeHtml(name);

  return {
    subject: "Your ExplainIt email is verified",
    text: [
      `Hello ${name},`,
      "",
      "Your email address has been verified and your ExplainIt account is now active.",
      `Sign in to begin learning: ${loginUrl}`,
      "",
      "If you did not verify this account, please reset your password immediately.",
    ].join("\n"),
    html: renderEditorialLayout({
      eyebrow: "ExplainIt · Confirmed",
      heading: "Your account is ready",
      bodyHtml: `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Hello ${safeName},</p>
        <p style="margin:0 0 6px;font-size:15px;line-height:1.6;">Your email address has been confirmed and your ExplainIt account is now active. You can sign in to explore courses, ask questions, and join study communities.</p>
      `,
      ctaLabel: "Log In to ExplainIt",
      ctaUrl: loginUrl,
      footerNote:
        "If you did not verify this account, please reset your password right away to protect your access.",
    }),
  };
}
