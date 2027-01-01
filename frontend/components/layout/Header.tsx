"use client";

import { useEffect, useState } from "react";
import Image from "@/components/ui/AppImage";
import { useLocation } from "react-router-dom";
import AppLink from "@/components/ui/AppLink";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Modal } from "@/components/ui/Modal";
import {
  ArrowRightIcon,
  MailIcon,
  MenuIcon,
  WhatsAppIcon,
} from "@/components/ui/icons";
import { useSiteActions } from "@/components/site/SiteActions";
import { useWebsiteConfig } from "@/components/site/WebsiteConfigProvider";
import { cn } from "@/lib/cn";
import { whatsappUrl } from "@/lib/site-config/url";

export function Header() {
  const { openBooking, openPayment } = useSiteActions();
  const website = useWebsiteConfig();
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const solid = !isHome || scrolled;
  const visibleLinks = website.navigation.links.filter(
    (link) => !link.feature || website.features[link.feature],
  );
  const { contact } = website;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function enquireFromMenu() {
    setMenuOpen(false);
    openBooking({ title: "Enquire now", type: "stay", interest: "stay" });
  }

  function payFromMenu() {
    setMenuOpen(false);
    openPayment();
  }

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-[80] transition-all duration-500 ease-soft",
          solid
            ? "border-0 bg-surface/95 py-3 shadow-none backdrop-blur-md"
            : "border-0 bg-gradient-to-b from-inverse-surface/40 to-transparent py-12",
        )}
      >
        <Container className="flex items-center justify-between gap-5">
          <button type="button" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className={cn("flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center", solid ? "text-on-surface" : "text-surface-lowest")}><MenuIcon className="h-8 w-8" /></button>

          <AppLink href={isHome ? "#top" : "/"} aria-label={`${website.name} — home`} className="absolute left-1/2 z-10 hidden -translate-x-1/2 md:block">
            <Image
              src={website.assets.logo}
              alt={website.name}
              width={330}
              height={120}
              priority
              className={cn(
                "w-auto scale-110 object-contain transition-[height,filter] duration-500 ease-soft",
                solid
                  ? "h-12 md:h-14"
                  : "h-16 brightness-0 invert drop-shadow-[0_1px_5px_rgba(0,0,0,0.35)] md:h-20",
              )}
            />
          </AppLink>

          <nav
            aria-label="Primary"
            className="hidden"
          >
            {visibleLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={cn(
                  "type-label-md uppercase transition-colors duration-150 ease-out",
                  solid
                    ? "text-on-surface-variant hover:text-primary"
                    : "text-surface-lowest/90 hover:text-surface-lowest",
                )}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="block">
              <Button
                variant={solid ? "primary" : "inverse"}
                size="sm"
                iconRight={<ArrowRightIcon className="h-3.5 w-3.5" />}
                onClick={() =>
                  openBooking({
                    title: "Enquire now",
                    type: "stay",
                    interest: "stay",
                  })
                }
              >
                Enquire now
              </Button>
            </div>

          </div>
        </Container>
      </header>

      <Modal
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        variant="drawer"
        className="!h-screen !max-h-none !w-full !max-w-none !rounded-none !bg-[#f6f2e9] !text-on-surface !shadow-none [&>div>button]:!top-7 [&>div>button]:!left-7 [&>div>button]:!right-auto [&>div>button]:!cursor-pointer [&>div>button]:!rounded-full [&>div>button]:!bg-white [&>div>button]:!p-3 [&>div>button]:!text-primary md:[&>div>button]:!top-10 md:[&>div>button]:!left-12"
      >
        <div className="relative flex min-h-full flex-col px-7 py-8 text-on-surface md:px-12 md:py-10">
          <Image src={website.assets.logo} alt={website.name} width={300} height={110} className="mx-auto h-16 w-auto object-contain" />
          <div className="mx-auto mt-16 grid w-full max-w-5xl gap-12 md:mt-auto md:mb-auto md:grid-cols-[1fr_1fr_0.9fr] md:items-center md:gap-16">
            <nav aria-label="Main menu" className="flex flex-col gap-5">
              {visibleLinks.slice(0, 4).map((link, i) => <AppLink key={link.href} href={link.href} onClick={() => setMenuOpen(false)} style={{ animationDelay: `${i * 70}ms` }} className="animate-reveal-up font-serif text-4xl leading-tight text-on-surface transition-colors hover:text-primary md:text-5xl">{link.label}</AppLink>)}
            </nav>
            <nav aria-label="More pages" className="flex flex-col gap-5">
              {visibleLinks.slice(4).map((link, i) => <AppLink key={link.href} href={link.href} onClick={() => setMenuOpen(false)} style={{ animationDelay: `${(i + 4) * 70}ms` }} className="animate-reveal-up font-serif text-4xl leading-tight text-on-surface transition-colors hover:text-primary md:text-5xl">{link.label}</AppLink>)}
              <button type="button" onClick={enquireFromMenu} className="text-left font-serif text-4xl leading-tight text-on-surface transition-colors hover:text-primary md:text-5xl">Enquire</button>
            </nav>
            <div className="space-y-7 border-l border-primary/20 pl-6 text-on-surface-variant">
              <div><p className="type-label-md uppercase tracking-widest text-primary">Contact us</p><p className="type-body-md mt-3">{contact.address}</p><a href={`mailto:${contact.email}`} className="type-body-md mt-1 block hover:text-primary">{contact.email}</a></div>
              <div><p className="type-label-md uppercase tracking-widest text-primary">Call for reservations</p><a href={contact.phoneHref} className="type-body-md mt-3 block hover:text-primary">{contact.phone}</a></div>
              <a href={whatsappUrl(website, `Namaste ${website.shortName}! I'd like to ask about a stay.`)} target="_blank" rel="noopener noreferrer" className="type-body-md inline-flex items-center gap-2 hover:text-primary"><WhatsAppIcon className="h-4 w-4" /> WhatsApp our hosts</a>
            </div>
          </div>
          <Button variant="outline" size="md" className="mt-10 self-start md:hidden" onClick={payFromMenu} iconLeft={<MailIcon className="h-4 w-4" />}>Pay advance</Button>
        </div>
      </Modal>
    </>
  );
}
