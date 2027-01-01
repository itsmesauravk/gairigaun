export { adminLoginOtpTemplate } from './admin-login-otp.template';
export type { AdminLoginOtpEmailPayload } from './admin-login-otp.template';
export { bookingReceivedTemplate } from './booking-received.template';
export type { BookingReceivedEmailPayload } from './booking-received.template';
export { bookingConfirmedTemplate } from './booking-confirmed.template';
export type { BookingConfirmedEmailPayload } from './booking-confirmed.template';
export { eventEnquiryReceivedTemplate } from './event-enquiry-received.template';
export type { EventEnquiryReceivedEmailPayload } from './event-enquiry-received.template';

import { adminLoginOtpTemplate } from './admin-login-otp.template';
import { bookingConfirmedTemplate } from './booking-confirmed.template';
import { bookingReceivedTemplate } from './booking-received.template';
import { eventEnquiryReceivedTemplate } from './event-enquiry-received.template';

/**
 * Central registry of available transactional email templates. Add new
 * templates here so they can be discovered and reused consistently.
 */
export const mailTemplates = {
  adminLoginOtp: adminLoginOtpTemplate,
  bookingReceived: bookingReceivedTemplate,
  bookingConfirmed: bookingConfirmedTemplate,
  eventEnquiryReceived: eventEnquiryReceivedTemplate,
} as const;
