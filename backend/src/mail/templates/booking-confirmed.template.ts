import type { MailTemplate } from '../mail.types';
import {
  escapeHtml,
  formatDisplayDate,
  formatDisplayDateTime,
  formatNpr,
  paymentMethodLabel,
} from './format';
import {
  paragraph,
  renderDetailRows,
  renderEmailLayout,
  renderTextDetails,
  type DetailRow,
} from './layout';

export interface BookingConfirmedEmailPayload {
  guestName: string;
  reference: string;
  item: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  total: number;
  amountPaid: number;
  method: string;
  paidAt: string;
  notes?: string | null;
}

export const bookingConfirmedTemplate: MailTemplate<BookingConfirmedEmailPayload> =
  {
    id: 'booking-confirmed',
    render(payload, context) {
      const balance = Math.max(0, payload.total - payload.amountPaid);
      const rows: DetailRow[] = [
        { label: 'Reference', value: payload.reference },
        { label: 'Villa', value: payload.item },
        { label: 'Arrival', value: formatDisplayDate(payload.checkIn) },
        { label: 'Departure', value: formatDisplayDate(payload.checkOut) },
        { label: 'Nights', value: String(payload.nights) },
        { label: 'Guests', value: String(payload.guests) },
        { label: 'Total', value: formatNpr(payload.total) },
        { label: 'Amount paid', value: formatNpr(payload.amountPaid) },
        { label: 'Balance due', value: formatNpr(balance) },
        { label: 'Payment method', value: paymentMethodLabel(payload.method) },
        {
          label: 'Paid on',
          value: formatDisplayDateTime(payload.paidAt),
        },
      ];
      if (payload.notes?.trim()) {
        rows.push({
          label: 'Your notes',
          value: payload.notes.trim(),
          multiline: true,
        });
      }

      const html = renderEmailLayout({
        context,
        preheader: `Booking ${payload.reference} is confirmed.`,
        heading: 'Your booking is confirmed',
        footerNote: `Please keep reference ${payload.reference} handy during your stay.`,
        bodyHtml: [
          paragraph(
            `Thank you, ${escapeHtml(payload.guestName)}. Your payment has been received and your stay at ${escapeHtml(payload.item)} is confirmed. Here is your booking summary and payment receipt.`,
          ),
          renderDetailRows(rows),
          paragraph(
            balance > 0
              ? `The remaining balance of ${escapeHtml(formatNpr(balance))} is due directly to the property.`
              : 'Your booking is paid in full. We look forward to welcoming you.',
            '0',
          ),
        ].join(''),
      });

      const text = [
        `Hi ${payload.guestName},`,
        '',
        `Your payment has been received and your stay at ${payload.item} is confirmed. Here is your booking summary and payment receipt.`,
        '',
        renderTextDetails(rows),
        '',
        balance > 0
          ? `The remaining balance of ${formatNpr(balance)} is due directly to the property.`
          : 'Your booking is paid in full. We look forward to welcoming you.',
        '',
        context.appName,
        context.siteUrl,
      ].join('\n');

      return {
        subject: `${context.appName}: Booking confirmed — ${payload.reference}`,
        html,
        text,
      };
    },
  };
