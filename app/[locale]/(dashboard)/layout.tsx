import { AppNav } from "@/components/layout/AppNav";
import { MobileNav } from "@/components/layout/MobileNav";
import { AppFooter } from "@/components/layout/AppFooter";
import { AnonymousShieldModal } from "@/components/privacy/AnonymousShieldModal";
import { PanicBlurCurtain } from "@/components/privacy/PanicBlurCurtain";
import { AnonymousTrialBanner } from "@/components/privacy/AnonymousTrialBanner";
import { AnonymousPaywallModal } from "@/components/privacy/AnonymousPaywallModal";
import { NotificationEngineProvider } from "@/components/notifications/NotificationEngineProvider";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <NotificationEngineProvider>
      <div className="flex min-h-dvh flex-col bg-[#fcfaf5]">
        <AnonymousTrialBanner />
        <AppNav />
        <main id="main-content" className="flex flex-1 flex-col" tabIndex={-1}>
          {children}
        </main>
        <AppFooter />
        <MobileNav />
        <AnonymousShieldModal />
        <AnonymousPaywallModal />
        <PanicBlurCurtain />
      </div>
    </NotificationEngineProvider>
  );
}
