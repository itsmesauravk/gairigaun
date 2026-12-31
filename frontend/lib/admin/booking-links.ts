import type { Booking } from "./types";

export type PublicBookingLink = {
  href: string;
  label: string;
};

/** Link from an admin booking record to the requested public stay/item. */
export function getBookingPublicLink(
  booking: Pick<Booking, "type" | "villaId" | "packageId" | "eventId">,
): PublicBookingLink | null {
  if (booking.type === "stay") {
    return {
      href: booking.villaId ? `/villas#villa-${booking.villaId}` : "/villas",
      label: "View stay",
    };
  }
  if (booking.type === "package") {
    return {
      href: booking.packageId
        ? `/packages#package-${booking.packageId}`
        : "/packages",
      label: "View package",
    };
  }
  if (booking.type === "event") {
    return {
      href: booking.eventId ? `/events#event-${booking.eventId}` : "/events",
      label: "View event",
    };
  }
  return null;
}

export function getEnquiryPublicLink(): PublicBookingLink {
  return { href: "/events#events", label: "View events" };
}
