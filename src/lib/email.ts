import { Resend } from "resend";

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

function fromAddress() {
  return (
    process.env.EMAIL_FROM ||
    "Women Who Move Africa <onboarding@resend.dev>"
  );
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const resend = getResend();
  if (!resend) {
    console.info("[email:skipped]", opts.to, opts.subject);
    return { ok: true, skipped: true };
  }
  try {
    const { error } = await resend.emails.send({
      from: fromAddress(),
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "send failed" };
  }
}

export function nominationConfirmationEmail(params: {
  nominatorName: string;
  nomineeName: string;
}) {
  const subject = "We received your nomination — Women Who Move Africa";
  const text = `Dear ${params.nominatorName},

Thank you for nominating ${params.nomineeName} for Women Who Move Africa.

She will be asked for her permission before anything about her is published. Our team will review your nomination and follow up if needed.

With gratitude,
Women Who Move Africa
Awards weekend: 13–14 March 2027`;

  const html = `<p>Dear ${escapeHtml(params.nominatorName)},</p>
<p>Thank you for nominating <strong>${escapeHtml(params.nomineeName)}</strong> for Women Who Move Africa.</p>
<p>She will be asked for her permission before anything about her is published. Our team will review your nomination and follow up if needed.</p>
<p>With gratitude,<br/>Women Who Move Africa<br/><em>Awards weekend: 13–14 March 2027</em></p>`;

  return { subject, text, html };
}

export function consentRequestEmail(params: {
  nomineeName: string;
  consentUrl: string;
}) {
  const subject = "You have been nominated — please confirm";
  const text = `Dear ${params.nomineeName},

Someone nominated you for Women Who Move Africa. Before we publish anything about you, we need your permission.

Confirm here (link expires): ${params.consentUrl}

Women Who Move Africa`;
  const html = `<p>Dear ${escapeHtml(params.nomineeName)},</p>
<p>Someone nominated you for Women Who Move Africa. Before we publish anything about you, we need your permission.</p>
<p><a href="${params.consentUrl}">Confirm your consent</a></p>
<p>Women Who Move Africa</p>`;
  return { subject, text, html };
}

export function voteCodeEmail(params: { code: string; nomineeName: string }) {
  const subject = `Your vote code for ${params.nomineeName}`;
  const text = `Your Women Who Move Africa People's Choice code is ${params.code}. It expires in 10 minutes. One vote per email.`;
  const html = `<p>Your People's Choice verification code for <strong>${escapeHtml(params.nomineeName)}</strong> is:</p>
<p style="font-size:28px;letter-spacing:4px;font-weight:700">${escapeHtml(params.code)}</p>
<p>Expires in 10 minutes. One vote per email — your vote is final.</p>`;
  return { subject, text, html };
}

export function adminMagicLinkEmail(params: { url: string }) {
  const subject = "WWMA admin sign-in link";
  const text = `Sign in to the WWMA admin: ${params.url}\nThis link expires in 15 minutes.`;
  const html = `<p><a href="${params.url}">Sign in to WWMA admin</a></p><p>This link expires in 15 minutes.</p>`;
  return { subject, text, html };
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
