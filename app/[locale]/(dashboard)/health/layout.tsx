import { HealthHubNav } from "@/components/health/HealthHubNav";

export default function HealthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="signature-health-pages flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8">
        <HealthHubNav />
        <div className="flex flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}
