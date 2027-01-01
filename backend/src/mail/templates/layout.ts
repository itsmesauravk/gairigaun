import type { MailTemplateContext } from '../mail.types';
import { escapeHtml } from './format';

export interface DetailRow {
  label: string;
  value: string;
  multiline?: boolean;
}

export function renderTextDetails(rows: DetailRow[]): string {
  return rows.map((row) => `${row.label}: ${row.value}`).join('\n');
}

export function renderDetailRows(rows: DetailRow[]): string {
  if (rows.length === 0) return '';
  const body = rows
    .map(
      (row) => `
        <tr>
          <td style="padding:10px 12px 10px 0;border-bottom:1px solid #edf1e8;color:#6b7566;font-size:14px;line-height:20px;vertical-align:top;width:38%;">${escapeHtml(row.label)}</td>
          <td style="padding:10px 0;border-bottom:1px solid #edf1e8;color:#243024;font-size:14px;line-height:20px;font-weight:600;vertical-align:top;">${escapeHtml(row.value).replace(/\r?\n/g, '<br />')}</td>
        </tr>`,
    )
    .join('');
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;margin:20px 0 8px;">${body}</table>`;
}

export function renderEmailLayout(params: {
  context: MailTemplateContext;
  preheader: string;
  heading: string;
  bodyHtml: string;
  footerNote?: string;
}): string {
  const { context, preheader, heading, bodyHtml, footerNote } = params;
  const appName = escapeHtml(context.appName);
  const siteUrl = escapeHtml(context.siteUrl);
  const year = new Date().getUTCFullYear();

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>${escapeHtml(heading)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f5f2eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#243024;">
    <div style="display:none;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${escapeHtml(preheader)}</div>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#f5f2eb;border-collapse:collapse;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:620px;background-color:#ffffff;border:1px solid #e3e7dc;border-radius:16px;border-collapse:separate;overflow:hidden;">
            <tr>
              <td style="background-color:#275d08;padding:22px 32px;">
                <a href="${siteUrl}" style="color:#ffffff;text-decoration:none;font-size:20px;font-weight:700;letter-spacing:0.04em;">${appName}</a>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 32px 24px;">
                <h1 style="margin:0 0 16px;color:#1d3315;font-size:24px;line-height:32px;font-weight:700;">${escapeHtml(heading)}</h1>
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px 22px;background-color:#fbfaf6;border-top:1px solid #eef1e8;color:#6b7566;font-size:12px;line-height:18px;">
                ${footerNote ? `<p style="margin:0 0 8px;">${escapeHtml(footerNote)}</p>` : ''}
                <p style="margin:0;">This is an automated message from ${appName}. Please do not reply directly unless a reply address is provided.</p>
                <p style="margin:6px 0 0;"><a href="${siteUrl}" style="color:#275d08;text-decoration:underline;">${siteUrl}</a></p>
                <p style="margin:6px 0 0;">&copy; ${year} ${appName}. All rights reserved.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function paragraph(html: string, marginBottom = '14px'): string {
  return `<p style="margin:0 0 ${marginBottom};color:#3d4939;font-size:15px;line-height:24px;">${html}</p>`;
}
