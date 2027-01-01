import type { MailTemplate } from '../mail.types';
import { escapeHtml } from './format';
import { paragraph, renderEmailLayout } from './layout';

export interface AdminLoginOtpEmailPayload {
  displayName?: string;
  code: string;
  expiresInMinutes: number;
}

export const adminLoginOtpTemplate: MailTemplate<AdminLoginOtpEmailPayload> = {
  id: 'admin-login-otp',
  render(payload, context) {
    const name = payload.displayName?.trim() || 'there';
    const minutes = Math.max(1, Math.round(payload.expiresInMinutes));
    const expiryLabel = `${minutes} minute${minutes === 1 ? '' : 's'}`;

    const html = renderEmailLayout({
      context,
      preheader: `Your ${context.appName} admin verification code expires in ${expiryLabel}.`,
      heading: 'Your admin verification code',
      footerNote: 'For security, never share this code with anyone.',
      bodyHtml: [
        paragraph(`Hi ${escapeHtml(name)},`),
        paragraph(
          `Use the verification code below to finish signing in to the ${escapeHtml(context.appName)} admin workspace.`,
        ),
        `<div style="margin:24px 0;padding:20px 24px;border:1px solid #d6e4cd;border-radius:12px;background-color:#f2f7ee;text-align:center;">
          <div style="color:#527047;font-size:12px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;">Verification code</div>
          <div style="margin-top:8px;color:#1d4e06;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:34px;font-weight:700;letter-spacing:0.28em;">${escapeHtml(payload.code)}</div>
          <div style="margin-top:8px;color:#527047;font-size:13px;">Expires in ${expiryLabel}</div>
        </div>`,
        paragraph(
          'If you did not attempt to sign in, you can safely ignore this email. Your account remains secure.',
          '0',
        ),
      ].join(''),
    });

    const text = [
      `Hi ${name},`,
      '',
      `Your ${context.appName} admin verification code is:`,
      '',
      payload.code,
      '',
      `This code expires in ${expiryLabel}.`,
      'If you did not attempt to sign in, you can safely ignore this email.',
      'For security, never share this code with anyone.',
      '',
      context.appName,
      context.siteUrl,
    ].join('\n');

    return {
      subject: `${context.appName}: Your admin verification code`,
      html,
      text,
    };
  },
};
