"use client";

import { Button } from "@/components/ui/Button";
import { CreditCardIcon, MailIcon } from "@/components/ui/icons";
import { useSiteActions } from "@/components/site/SiteActions";

export function MobileActionBar() {
  const { openBooking, openPayment } = useSiteActions();

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant/50 bg-surface-lowest/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-12px_32px_-16px_rgba(70,52,32,0.28)] backdrop-blur-md md:hidden">
      <div className="mx-auto grid max-w-md grid-cols-2 gap-3">
        <Button
          type="button"
          variant="outline"
          size="md"
          iconLeft={<MailIcon className="h-4 w-4" />}
          onClick={() =>
            openBooking({ title: "Enquire now", type: "stay", interest: "stay" })
          }
        >
          Enquire
        </Button>
        <Button
          type="button"
          variant="primary"
          size="md"
          iconLeft={<CreditCardIcon className="h-4 w-4" />}
          onClick={() => openPayment()}
        >
          Pay advance
        </Button>
      </div>
    </div>
  );
}
