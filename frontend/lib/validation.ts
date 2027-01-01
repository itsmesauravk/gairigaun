import { z } from "zod";

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a valid date.");

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^[0-9+\-\s()]{7,20}$/, "Please enter a valid phone number.");

export const reservationSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Please enter your full name.")
      .max(100, "Please keep your name under 100 characters."),
    email: z.email("Please enter a valid email address."),
    phone: phoneSchema.optional(),
    arrival: isoDateSchema,
    departure: isoDateSchema,
    guests: z
      .number()
      .int("Guests must be a whole number.")
      .min(1, "At least one guest is required.")
      .max(8, "Please enquire directly for more than 8 guests."),
    notes: z
      .string()
      .trim()
      .max(1000, "Please keep notes under 1000 characters.")
      .optional(),
    interest: z.string().trim().max(200).optional(),
    villa: z.string().trim().max(100).optional(),
    package: z.string().trim().max(100).optional(),
    type: z.enum(["stay", "package", "event", "general"]).optional(),
    intent: z.enum(["booking", "enquiry"]).optional(),
  })
  .refine((data) => data.departure > data.arrival, {
    message: "Departure must be after arrival.",
    path: ["departure"],
  });

export const newsletterSchema = z.object({
  email: z.email("Please enter a valid email address."),
});

export const eventEnquirySchema = z.object({
  eventType: z.string().trim().min(2, "Please choose an event type."),
  date: isoDateSchema,
  guests: z
    .number()
    .int("Guests must be a whole number.")
    .min(1, "At least one guest is required.")
    .max(1000, "Please contact us directly for more than 1,000 guests."),
  organisation: z
    .string()
    .trim()
    .max(120, "Please keep the organisation name under 120 characters.")
    .optional(),
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(100, "Please keep your name under 100 characters."),
  phone: phoneSchema,
  email: z.email("Please enter a valid email address."),
  notes: z
    .string()
    .trim()
    .max(1000, "Please keep notes under 1000 characters.")
    .optional(),
});

export const reviewSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name.")
    .max(80, "Please keep your name under 80 characters."),
  location: z
    .string()
    .trim()
    .max(80, "Please keep your location under 80 characters.")
    .optional(),
  stay: z
    .string()
    .trim()
    .max(100, "Please keep this under 100 characters.")
    .optional(),
  rating: z
    .number()
    .int()
    .min(1, "Please choose a star rating.")
    .max(5, "Please choose between 1 and 5 stars."),
  quote: z
    .string()
    .trim()
    .min(10, "Please share a little more about your stay.")
    .max(600, "Please keep your review under 600 characters."),
});

export const paymentMethods = ["card", "esewa", "khalti"] as const;

export const paymentSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Please enter the guest's full name.")
      .max(100, "Please keep the name under 100 characters."),
    email: z.email("Please enter a valid email address."),
    phone: phoneSchema,
    villaId: z.string().trim().min(1, "Please choose a villa."),
    arrival: isoDateSchema,
    departure: isoDateSchema,
    guests: z
      .number()
      .int("Guests must be a whole number.")
      .min(1, "At least one guest is required.")
      .max(8, "Please enquire directly for more than 8 guests."),
    method: z.enum(paymentMethods),
    paymentDetail: z
      .string()
      .trim()
      .min(3, "Please complete the payment details.")
      .max(80),
    notes: z.string().trim().max(500).optional(),
  })
  .refine((data) => data.departure > data.arrival, {
    message: "Departure must be after arrival.",
    path: ["departure"],
  });

const optionalText = z.string().trim().max(80).optional().or(z.literal(""));

export const paymentFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Please enter the guest's full name.")
      .max(100, "Please keep the name under 100 characters."),
    email: z.email("Please enter a valid email address."),
    phone: phoneSchema,
    villaId: z.string().trim().min(1, "Please choose a villa."),
    arrival: isoDateSchema,
    departure: isoDateSchema,
    guests: z
      .number()
      .int("Guests must be a whole number.")
      .min(1, "At least one guest is required.")
      .max(8, "Please enquire directly for more than 8 guests."),
    method: z.enum(paymentMethods),
    cardNumber: optionalText,
    expiry: optionalText,
    cvc: optionalText,
    walletId: optionalText,
    notes: z
      .string()
      .trim()
      .max(500, "Please keep notes under 500 characters.")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.departure <= data.arrival) {
      ctx.addIssue({
        code: "custom",
        path: ["departure"],
        message: "Departure must be after arrival.",
      });
    }

    if (data.method === "card") {
      if (!/^\d{16}$/.test((data.cardNumber ?? "").replace(/\s/g, ""))) {
        ctx.addIssue({
          code: "custom",
          path: ["cardNumber"],
          message: "Enter a 16-digit card number.",
        });
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(data.expiry ?? "")) {
        ctx.addIssue({
          code: "custom",
          path: ["expiry"],
          message: "Use the format MM/YY.",
        });
      }
      if (!/^\d{3,4}$/.test(data.cvc ?? "")) {
        ctx.addIssue({
          code: "custom",
          path: ["cvc"],
          message: "Enter the 3 or 4 digit CVC.",
        });
      }
    } else if (
      !/^\d{7,15}$/.test((data.walletId ?? "").replace(/\s/g, ""))
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["walletId"],
        message: "Enter the mobile number linked to your wallet.",
      });
    }
  });

export const packageItemSchema = z.object({
  id: z.string().trim().min(1).max(60),
  name: z
    .string()
    .trim()
    .min(2, "Package name must be at least 2 characters.")
    .max(80),
  price: z
    .number()
    .finite("Price must be a number.")
    .min(0, "Price cannot be negative.")
    .max(1_000_000, "Price looks too high."),
  unit: z
    .string()
    .trim()
    .min(1, "Please describe what the price covers.")
    .max(80),
  perPerson: z.boolean(),
  description: z
    .string()
    .trim()
    .min(5, "Please add a short description.")
    .max(500),
  inclusions: z
    .array(z.string().trim().min(1).max(100))
    .max(10, "Please list up to 10 inclusions."),
  image: z.string().trim().optional(),
  badge: z.string().trim().max(60).optional(),
  active: z.boolean(),
});

export const packagesUpdateSchema = z.object({
  packages: z
    .array(packageItemSchema)
    .min(1, "Keep at least one package.")
    .max(12, "Please keep up to 12 packages."),
});

export const availabilitySchema = z
  .object({
    villaId: z.string().trim().min(1, "Please choose a villa."),
    arrival: isoDateSchema,
    departure: isoDateSchema,
    guests: z
      .number()
      .int("Guests must be a whole number.")
      .min(1, "At least one guest is required.")
      .max(8, "Please enquire directly for more than 8 guests."),
  })
  .refine((data) => data.departure > data.arrival, {
    message: "Departure must be after arrival.",
    path: ["departure"],
  });

export type ReservationValues = z.infer<typeof reservationSchema>;
export type NewsletterValues = z.infer<typeof newsletterSchema>;
export type EventEnquiryValues = z.infer<typeof eventEnquirySchema>;
export type ReviewValues = z.infer<typeof reviewSchema>;
export type PaymentValues = z.infer<typeof paymentSchema>;
export type PaymentFormValues = z.infer<typeof paymentFormSchema>;
export type PackageItemValues = z.infer<typeof packageItemSchema>;
export type AvailabilityValues = z.infer<typeof availabilitySchema>;
