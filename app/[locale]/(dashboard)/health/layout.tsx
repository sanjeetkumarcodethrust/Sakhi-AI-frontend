import { HealthHubNav } from "@/components/health/HealthHubNav";

export default function HealthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="signature-health-pages flex w-full flex-1 flex-col bg-[#fcfaf5]">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-5 sm:px-6 lg:px-8">
        <HealthHubNav />
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}
