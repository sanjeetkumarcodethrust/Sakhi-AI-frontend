import Link from "next/link";
import { SignatureBrand } from "@/components/layout/SignatureBrand";

export default function NotFound() {
  return (
    <main id="main-content" className="signature-utility mx-auto min-h-screen max-w-3xl px-4" tabIndex={-1}>
      <Link href="/" aria-label="Sakhi home"><SignatureBrand /></Link>
      <section className="signature-intro-panel mt-8">
        <h1>Page not found</h1>
        <p className="my-5 max-w-md text-sm leading-relaxed text-ink/75">
          The page may have moved or the link may have changed.
        </p>
        <Link className="signature-action" href="/">Back to Sakhi</Link>
      </section>
    </main>
  );
}
