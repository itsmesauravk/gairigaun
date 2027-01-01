import type { MailTemplate } from '../mail.types';
import {
  bookingTypeLabel,
  escapeHtml,
  formatDisplayDate,
  formatNpr,
} from './format';
import {
  paragraph,
  renderDetailRows,
  renderEmailLayout,
  renderTextDetails,
  type DetailRow,
} from './layout';

export interface BookingReceivedEmailPayload {
  guestName: string;
  reference: string;
  item: string;
  type: string;
  intent?: 'booking' | 'enquiry' | string;
  checkIn: string;
  checkOut: string;
  guests: number;
  amount: number;
  deposit: number;
  notes?: string | null;
}

export const bookingReceivedTemplate: MailTemplate<BookingReceivedEmailPayload> =
  {
    id: 'booking-received',
    render(payload, context) {
      const isEnquiry =
        payload.intent === 'enquiry' ||
        payload.type === 'event' ||
        payload.type === 'general';
      const heading = isEnquiry
        ? "We've received your enquiry"
        : "We've received your booking request";
      const plainIntro = isEnquiry
        ? `Thank you, ${payload.guestName}. Your enquiry for ${payload.item} has been received. This is not a booking, so your dates are not held. Our team will contact you with availability and next steps shortly.`
        : `Thank you, ${payload.guestName}. Your booking request for ${payload.item} has been received. Our team will confirm availability and next steps shortly.`;
      const htmlIntro = isEnquiry
        ? `Thank you, ${escapeHtml(payload.guestName)}. Your enquiry for ${escapeHtml(payload.item)} has been received. This is not a booking, so your dates are not held. Our team will contact you with availability and next steps shortly.`
        : `Thank you, ${escapeHtml(payload.guestName)}. Your booking request for ${escapeHtml(payload.item)} has been received. Our team will confirm availability and next steps shortly.`;

      const rows: DetailRow[] = [
        { label: 'Reference', value: payload.reference },
        { label: 'Type', value: bookingTypeLabel(payload.type) },
        { label: 'Selection', value: payload.item },
        {
          label: isEnquiry ? 'Preferred arrival' : 'Arrival',
          value: formatDisplayDate(payload.checkIn),
        },
        {
          label: isEnquiry ? 'Preferred departure' : 'Departure',
          value: formatDisplayDate(payload.checkOut),
        },
        { label: 'Guests', value: String(payload.guests) },
      ];
      if (payload.amount > 0) {
        rows.push({
          label: 'Estimated total',
          value: formatNpr(payload.amount),
        });
      }
      if (payload.deposit > 0) {
        rows.push({
          label: 'Advance to confirm',
          value: formatNpr(payload.deposit),
        });
      }
      if (payload.notes?.trim()) {
        rows.push({
          label: 'Your notes',
          value: payload.notes.trim(),
          multiline: true,
        });
      }

      const closing = isEnquiry
        ? 'This is only an enquiry — no dates are reserved. A member of our team will contact you with availability and next steps using the details you provided.'
        : 'Your booking request is pending. Your dates are not held until our team confirms the booking or you pay the 30% advance. We will contact you shortly with the next steps.';

      const html = renderEmailLayout({
        context,
        preheader: `${heading} — reference ${payload.reference}.`,
        heading,
        footerNote: `Please keep reference ${payload.reference} handy when contacting us.`,
        bodyHtml: [
          paragraph(htmlIntro),
          renderDetailRows(rows),
          paragraph(
            `<strong style="color:#243024;">What happens next?</strong> ${escapeHtml(closing)}`,
            '0',
          ),
        ].join(''),
      });

      const text = [
        `Hi ${payload.guestName},`,
        '',
        plainIntro,
        '',
        renderTextDetails(rows),
        '',
        `What happens next? ${closing}`,
        '',
        `Reference: ${payload.reference}`,
        context.appName,
        context.siteUrl,
      ].join('\n');

      return {
        subject: `${context.appName}: ${heading} — ${payload.reference}`,
        html,
        text,
      };
    },
  };
