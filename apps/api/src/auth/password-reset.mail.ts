import { messagesFor } from '../i18n/messages.js';
import type { Mail } from '../mail/mail-sender.js';

/**
 * The email with the reset link. It leaves out the account's name: anyone can sign up with
 * someone else's address, and the name would put their text in that person's inbox.
 */
export function passwordResetMail(to: string, locale: string, url: string): Mail {
  const m = messagesFor(locale);
  return {
    to,
    subject: m.resetSubject,
    text: [m.resetIntro, url, m.resetExpiry, m.resetIgnore].join('\n\n'),
    html: `<!doctype html>
<html lang="${locale === 'en' ? 'en' : 'ro'}">
  <body style="margin:0;padding:24px;background:#f5f5f7;font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1d2433">
    <div style="max-width:480px;margin:0 auto;padding:32px;background:#ffffff;border-radius:16px">
      <h1 style="margin:0 0 16px;font-size:22px">${m.resetSubject}</h1>
      <p style="margin:0 0 24px">${m.resetIntro}</p>
      <p style="margin:0 0 24px"><a href="${url}" style="display:inline-block;padding:14px 24px;background:#2b5fb0;border-radius:12px;color:#ffffff;font-weight:bold;text-decoration:none">${m.resetButton}</a></p>
      <p style="margin:0 0 12px">${m.resetExpiry}</p>
      <p style="margin:0 0 24px">${m.resetIgnore}</p>
      <p style="margin:0;font-size:13px;color:#5b6474">${m.resetFallback}<br><a href="${url}" style="color:#2b5fb0;word-break:break-all">${url}</a></p>
    </div>
  </body>
</html>`,
  };
}
