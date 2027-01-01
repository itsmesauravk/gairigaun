const DISPLAY_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

const DISPLAY_DATE_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'UTC',
  timeZoneName: 'short',
});

const NPR_FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeHtmlWithBreaks(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, '<br />');
}

export function formatDisplayDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return DISPLAY_DATE_FORMATTER.format(date);
}

export function formatDisplayDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return DISPLAY_DATE_TIME_FORMATTER.format(date);
}

export function formatNpr(value: number): string {
  return `NPR ${NPR_FORMATTER.format(Math.round(value))}`;
}

export function bookingTypeLabel(value: string): string {
  switch (value) {
    case 'stay':
      return 'Villa stay';
    case 'package':
      return 'Package';
    case 'event':
      return 'Event';
    case 'general':
      return 'General enquiry';
    default:
      return value;
  }
}

export function paymentMethodLabel(value: string): string {
  switch (value) {
    case 'card':
      return 'Card';
    case 'esewa':
      return 'eSewa';
    case 'khalti':
      return 'Khalti';
    default:
      return value;
  }
}
