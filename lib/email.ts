import nodemailer from "nodemailer";

let cachedTransporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;

  if (!host || !user || !pass) {
    throw new Error(
      "SMTP_HOST, SMTP_USER e SMTP_PASSWORD precisam estar definidos no ambiente para enviar e-mails."
    );
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
  return cachedTransporter;
}

function getFromAddress() {
  return process.env.SMTP_FROM || process.env.SMTP_USER || "";
}

function escapeHtml(value: string) {
  const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return value.replace(/[&<>"']/g, (ch) => entities[ch]);
}

const readerUrl = "https://honestamenteitamar.com.br/acessar";

function readerEmail(bookTitle: string, code: string, approved: boolean) {
  const title = escapeHtml(bookTitle);
  const heading = approved ? "Pagamento confirmado" : "Seu código de acesso";
  const intro = approved ? "Sua compra foi confirmada. Você já pode ler" : "Use o código abaixo para acessar";
  const footer = approved
    ? "Se o código expirar, peça outro na área de leitura usando o e-mail da compra."
    : "Se não foi você quem pediu este código, ignore este e-mail.";
  return {
    text: `${heading}\n\n${intro} ${bookTitle}.\nCódigo: ${code} (válido por 10 minutos).\n${readerUrl}\n\n${footer}`,
    html: `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f4ef;font-family:Arial,sans-serif;color:#142338;">
        <tr><td align="center" style="padding:24px 12px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#fff;border:1px solid #e5e8ed;">
            <tr><td style="background:#173653;color:#fff;padding:24px;font-family:Georgia,serif;font-size:24px;">Honestamente, Itamar.</td></tr>
            <tr><td style="padding:24px;font-size:16px;line-height:1.55;">
              <h1 style="font:700 26px/1.2 Georgia,serif;margin:0 0 12px;">${heading}</h1>
              <p>${intro} <strong>${title}</strong>.</p>
              <p style="margin:16px 0 0;font-size:14px;">Código de 6 dígitos · válido por 10 minutos</p>
              <p style="background:#edf3fa;border-radius:8px;padding:14px 8px;text-align:center;font-size:30px;font-weight:bold;letter-spacing:.14em;margin:8px 0 20px;">${escapeHtml(code)}</p>
              <p><a href="${readerUrl}" style="display:inline-block;background:#173653;border-radius:6px;color:#fff;text-decoration:none;font-weight:bold;padding:12px 18px;">Abrir área de leitura</a></p>
              <p style="font-size:14px;color:#435469;">${footer}</p>
            </td></tr>
          </table>
        </td></tr>
      </table>`,
  };
}

export async function sendAccessCodeEmail(to: string, bookTitle: string, code: string) {
  await getTransporter().sendMail({
    from: getFromAddress(),
    to,
    subject: "Seu código de acesso | Honestamente Itamar",
    ...readerEmail(bookTitle, code, false),
  });
}

export async function sendPurchaseConfirmedEmail(to: string, bookTitle: string, code: string) {
  await getTransporter().sendMail({
    from: getFromAddress(),
    to,
    subject: `Pagamento confirmado | ${bookTitle}`,
    ...readerEmail(bookTitle, code, true),
  });
}
