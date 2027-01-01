import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { WebsiteConfigProvider } from "@/components/site/WebsiteConfigProvider";
import HomePage from "@/app/page";
import AboutPage from "@/app/about/page";
import EventsPage from "@/app/events/page";
import GalleryPage from "@/app/gallery/page";
import JournalPage from "@/app/journal/page";
import PackagesPage from "@/app/packages/page";
import VillasPage from "@/app/villas/page";
import AdminLoginPage from "@/app/admin/login/page";
import AdminProtectedLayout from "@/app/admin/(protected)/layout";
import AdminOverviewPage from "@/app/admin/(protected)/page";
import AdminBookingsPage from "@/app/admin/(protected)/bookings/page";
import AdminCalendarPage from "@/app/admin/(protected)/calendar/page";
import AdminContentPage from "@/app/admin/(protected)/content/page";
import AdminEnquiriesPage from "@/app/admin/(protected)/enquiries/page";
import AdminPackagesPage from "@/app/admin/(protected)/packages/page";
import AdminProfilePage from "@/app/admin/(protected)/profile/page";
import AdminSettingsPage from "@/app/admin/(protected)/settings/page";
import AdminTeamPage from "@/app/admin/(protected)/team/page";
import AdminVillasPage from "@/app/admin/(protected)/villas/page";

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const frame = window.requestAnimationFrame(() => {
        const target = document.getElementById(id);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          window.scrollTo(0, 0);
        }
      });
      return () => window.cancelAnimationFrame(frame);
    }

    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <WebsiteConfigProvider>
      <SmoothScroll />
      <ScrollManager />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/journal" element={<JournalPage />} />
        <Route path="/packages" element={<PackagesPage />} />
        <Route path="/villas" element={<VillasPage />} />

        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<AdminProtectedLayout />}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="calendar" element={<AdminCalendarPage />} />
          <Route path="content" element={<AdminContentPage />} />
          <Route path="enquiries" element={<AdminEnquiriesPage />} />
          <Route path="packages" element={<AdminPackagesPage />} />
          <Route path="profile" element={<AdminProfilePage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="team" element={<AdminTeamPage />} />
          <Route path="villas" element={<AdminVillasPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster
        position="top-right"
        gap={12}
        offset={20}
        toastOptions={{
          style: {
            background: "var(--surface-container-lowest)",
            color: "var(--on-surface)",
            border: "1px solid var(--outline-variant)",
            borderRadius: "6px",
            boxShadow: "var(--shadow-warm)",
            fontFamily: "var(--font-sans)",
            padding: "14px 16px",
            alignItems: "flex-start",
          },
          classNames: {
            title: "text-[13px] leading-snug font-semibold text-on-surface!",
            description:
              "text-[12.5px] leading-snug text-on-surface-variant!",
            success: "[&_[data-icon]]:text-primary!",
            error: "[&_[data-icon]]:text-error!",
            warning: "[&_[data-icon]]:text-secondary!",
            info: "[&_[data-icon]]:text-secondary!",
          },
        }}
      />
    </WebsiteConfigProvider>
  );
}
