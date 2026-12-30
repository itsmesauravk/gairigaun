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
import {
  defaultPackages,
  villas as defaultVillas,
  type Package,
  type Review,
  type Villa,
} from "@/lib/content";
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
  const [booking, setBooking] = useState<BookingState>(null);
  const [payment, setPayment] = useState<PaymentState>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [packageManagerOpen, setPackageManagerOpen] = useState(false);
  const [packages, setPackages] = useState<Package[]>(defaultPackages);
  const [villas, setVillas] = useState<Villa[]>(defaultVillas);
  const [recentReview, setRecentReview] = useState<Review | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/packages", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { packages?: Package[] } | null) => {
        if (!cancelled && Array.isArray(data?.packages)) {
          setPackages(data.packages);
        }
      })
      .catch(() => {
        // Keep the built-in packages if the local store is unavailable.
      });

    fetch("/api/villas", { cache: "no-store" })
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
        // Keep the built-in villas if the API is unavailable.
      });

    return () => {
      cancelled = true;
    };
  }, []);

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

  const value = useMemo<SiteActionsContextValue>(
    () => ({
      openBooking,
      openPayment,
      openReview,
      openPackageManager,
      packages,
      setPackages,
      villas,
      recentReview,
    }),
    [
      openBooking,
      openPayment,
      openReview,
      openPackageManager,
      packages,
      villas,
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
          packages={packages}
          villas={villas}
          onProceedToPayment={proceedToPayment}
        />
      ) : null}
      {payment ? (
        <PaymentModal
          open
          onClose={closePayment}
          initial={payment.initial}
          villas={villas}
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
          packages={packages}
          onSaved={setPackages}
        />
      ) : null}
    </SiteActionsContext.Provider>
  );
}
