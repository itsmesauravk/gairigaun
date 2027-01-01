import type { MailTemplate } from '../mail.types';
import { escapeHtml, formatDisplayDate } from './format';
import {
  paragraph,
  renderDetailRows,
  renderEmailLayout,
  renderTextDetails,
  type DetailRow,
} from './layout';

export interface EventEnquiryReceivedEmailPayload {
  name: string;
  reference: string;
  eventType: string;
  date: string;
  guests: number;
  organisation?: string | null;
  notes?: string | null;
}

export const eventEnquiryReceivedTemplate: MailTemplate<EventEnquiryReceivedEmailPayload> =
  {
    id: 'event-enquiry-received',
    render(payload, context) {
      const rows: DetailRow[] = [
        { label: 'Reference', value: payload.reference },
        { label: 'Event type', value: payload.eventType },
        { label: 'Preferred date', value: formatDisplayDate(payload.date) },
        { label: 'Guests', value: String(payload.guests) },
      ];
      if (payload.organisation?.trim()) {
        rows.push({
          label: 'Organisation',
          value: payload.organisation.trim(),
        });
      }
      if (payload.notes?.trim()) {
        rows.push({
          label: 'Your notes',
          value: payload.notes.trim(),
          multiline: true,
        });
      }

      const intro = `Thank you, ${escapeHtml(payload.name)}. We have received your event enquiry for ${escapeHtml(payload.eventType)}. Our team will review the details and get back to you shortly.`;

      const html = renderEmailLayout({
        context,
        preheader: `Event enquiry ${payload.reference} received.`,
        heading: "We've received your event enquiry",
        footerNote: `Please keep reference ${payload.reference} handy when contacting us.`,
        bodyHtml: [
          paragraph(intro),
          renderDetailRows(rows),
          paragraph(
            'If your plans change or you need to share more details, simply reply to this email or contact our team.',
            '0',
          ),
        ].join(''),
      });

      const text = [
        `Hi ${payload.name},`,
        '',
        `We have received your event enquiry for ${payload.eventType}. Our team will review the details and get back to you shortly.`,
        '',
        renderTextDetails(rows),
        '',
        'If your plans change or you need to share more details, simply reply to this email or contact our team.',
        '',
        context.appName,
        context.siteUrl,
      ].join('\n');

      return {
        subject: `${context.appName}: Event enquiry received — ${payload.reference}`,
        html,
        text,
      };
    },
  };
