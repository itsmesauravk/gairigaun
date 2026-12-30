"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useWebsiteConfig } from "@/components/site/WebsiteConfigProvider";

type LegalDocument = "privacy" | "terms";

function legalDocuments(email: string): Record<
  LegalDocument,
  { title: string; paragraphs: string[] }
> {
  return {
    privacy: {
      title: "Privacy Policy",
      paragraphs: [
        "We only collect the details you share with us — your name, email address, phone number, travel dates, and any notes you add to an enquiry or review — so we can reply to your request, confirm your booking and prepare for your stay.",
        `Your information is never sold or shared with third parties for marketing. You can ask us to correct or remove your details at any time by writing to ${email}.`,
      ],
    },
    terms: {
      title: "Terms of Stay",
      paragraphs: [
        "Stays and packages are confirmed once our host replies with availability and a written confirmation. Villa rates include breakfast, Wi-Fi and applicable taxes for the number of guests noted in your booking, unless stated otherwise.",
        "A 30% advance holds your booking; the balance is payable on arrival. The advance checkout on this site is a demonstration and does not collect a real payment. Plans change, so please tell us at least seven days ahead where possible — we will always try to move your dates rather than cancel.",
      ],
    },
  };
}

export function LegalLinks() {
  const website = useWebsiteConfig();
  const [active, setActive] = useState<LegalDocument | null>(null);
  const documents = legalDocuments(website.contact.email);
  const document = active ? documents[active] : null;

  return (
    <>
      <span className="type-label-sm inline-flex items-center gap-2 text-on-primary/60">
        <button
          type="button"
          onClick={() => setActive("privacy")}
          className="transition-colors duration-150 hover:text-on-primary"
        >
          Privacy
        </button>
        <span aria-hidden>·</span>
        <button
          type="button"
          onClick={() => setActive("terms")}
          className="transition-colors duration-150 hover:text-on-primary"
        >
          Terms
        </button>
      </span>

      <Modal
        open={active !== null}
        onClose={() => setActive(null)}
        title={document?.title}
        width="sm"
        footer={
          <Button variant="outline" size="sm" onClick={() => setActive(null)}>
            Close
          </Button>
        }
      >
        <div className="space-y-4">
          {document?.paragraphs.map((paragraph) => (
            <p key={paragraph} className="type-body-md text-on-surface-variant">
              {paragraph}
            </p>
          ))}
        </div>
      </Modal>
    </>
  );
}
