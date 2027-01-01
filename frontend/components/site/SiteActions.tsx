"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Package, Review, Villa } from "@/lib/content";
import { publicApiFetch } from "@/lib/api/backend";
import {
  useWebsiteConfig,
  useWebsiteConfigReady,
} from "./WebsiteConfigProvider";
import { BookingModal, type BookingInitial } from "./BookingModal";
import { PaymentModal, type PaymentInitial } from "./PaymentModal";
import { ReviewModal } from "./ReviewModal";
import { PackageManagerModal } from "./PackageManagerModal";

type SiteActionsContextValue = {
  openBooking: (initial?: BookingInitial) => void;
  openPayment: (initial?: PaymentInitial) => void;
  openReview: () => void;
  openPackageManager: () => void;
  packages: Package[];
  setPackages: (packages: Package[]) => void;
  villas: Villa[];
  recentReview: Review | null;
};

const EMPTY_PACKAGES: Package[] = [];
const EMPTY_VILLAS: Villa[] = [];

const SiteActionsContext = createContext<SiteActionsContextValue | null>(null);

export function useSiteActions(): SiteActionsContextValue {
  const context = useContext(SiteActionsContext);
  if (!context) {
    throw new Error("useSiteActions must be used inside SiteActionsProvider");
  }
  return context;
}

type BookingState = { initial?: BookingInitial } | null;
type PaymentState = { initial?: PaymentInitial } | null;

export function SiteActionsProvider({ children }: { children: ReactNode }) {
  const website = useWebsiteConfig();
  const configReady = useWebsiteConfigReady();
  const packagesEnabled = configReady && website.features.packages;
  const villasEnabled = configReady && website.features.villas;
  const [booking, setBooking] = useState<BookingState>(null);
  const [payment, setPayment] = useState<PaymentState>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [packageManagerOpen, setPackageManagerOpen] = useState(false);
  const [packages, setPackages] = useState<Package[]>([]);
  const [villas, setVillas] = useState<Villa[]>([]);
  const [recentReview, setRecentReview] = useState<Review | null>(null);

  useEffect(() => {
    if (!packagesEnabled) return;
    let cancelled = false;
    publicApiFetch("/api/packages", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { packages?: Package[] } | null) => {
        if (!cancelled && Array.isArray(data?.packages)) {
          setPackages(data.packages);
        }
      })
      .catch(() => {
        // Leave the list empty when the backend is unavailable.
      });

    return () => {
      cancelled = true;
    };
  }, [packagesEnabled]);

  useEffect(() => {
    if (!villasEnabled) return;
    let cancelled = false;
    publicApiFetch("/api/villas", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: Villa[] | { villas?: Villa[] } | null) => {
        const nextVillas = Array.isArray(data)
          ? data
          : Array.isArray(data?.villas)
            ? data.villas
            : null;
        if (!cancelled && nextVillas) {
          setVillas(nextVillas);
        }
      })
      .catch(() => {
        // Leave the list empty when the backend is unavailable.
      });

    return () => {
      cancelled = true;
    };
  }, [villasEnabled]);

  const openBooking = useCallback((initial?: BookingInitial) => {
    setPayment(null);
    setBooking({ initial });
  }, []);

  const openPayment = useCallback((initial?: PaymentInitial) => {
    setBooking(null);
    setPayment({ initial });
  }, []);

  const closeBooking = useCallback(() => setBooking(null), []);
  const closePayment = useCallback(() => setPayment(null), []);
  const openReview = useCallback(() => setReviewOpen(true), []);
  const closeReview = useCallback(() => setReviewOpen(false), []);
  const openPackageManager = useCallback(() => setPackageManagerOpen(true), []);
  const closePackageManager = useCallback(() => setPackageManagerOpen(false), []);

  const proceedToPayment = useCallback((values: PaymentInitial) => {
    setBooking(null);
    setPayment({ initial: values });
  }, []);

  const handleReviewSubmitted = useCallback((review: Review) => {
    setRecentReview(review);
  }, []);

  const activePackages = packagesEnabled ? packages : EMPTY_PACKAGES;
  const activeVillas = villasEnabled ? villas : EMPTY_VILLAS;

  const value = useMemo<SiteActionsContextValue>(
    () => ({
      openBooking,
      openPayment,
      openReview,
      openPackageManager,
      packages: activePackages,
      setPackages,
      villas: activeVillas,
      recentReview,
    }),
    [
      openBooking,
      openPayment,
      openReview,
      openPackageManager,
      activePackages,
      activeVillas,
      recentReview,
    ],
  );

  return (
    <SiteActionsContext.Provider value={value}>
      {children}
      {booking ? (
        <BookingModal
          open
          onClose={closeBooking}
          initial={booking.initial}
          packages={activePackages}
          villas={activeVillas}
          onProceedToPayment={proceedToPayment}
        />
      ) : null}
      {payment ? (
        <PaymentModal
          open
          onClose={closePayment}
          initial={payment.initial}
          villas={activeVillas}
        />
      ) : null}
      {reviewOpen ? (
        <ReviewModal
          open
          onClose={closeReview}
          onSubmitted={handleReviewSubmitted}
        />
      ) : null}
      {packageManagerOpen ? (
        <PackageManagerModal
          open
          onClose={closePackageManager}
          packages={activePackages}
          onSaved={setPackages}
        />
      ) : null}
    </SiteActionsContext.Provider>
  );
}
