import Link from 'next/link';
import { InkImage } from '@/components/site/InkLogo';
import { CURRENT_CAMP } from '@/lib/camps/current';

/**
 * One-screen frame shared by /contribute and its thank-you page: a small
 * header, the content in the middle, and the widow's-offering painting along
 * the bottom edge (same layout as /prayer).
 */
export function ContributeShell({
  children,
  labelledBy,
}: {
  children: React.ReactNode;
  labelledBy: string;
}) {
  return (
    <main className="site-paper site-font relative flex min-h-svh flex-col overflow-hidden">
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-5xl shrink-0 items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ink)]"
        >
          <InkImage src="/images/logo.png" label="" className="size-8" />
          <span className="text-[13px] font-bold tracking-[0.14em] text-[var(--text-strong)]">
            YESCA TEAM
          </span>
        </Link>
        <Link href="/register" className="link-quiet text-sm font-medium">
          {CURRENT_CAMP.title}
        </Link>
      </header>

      <section
        aria-labelledby={labelledBy}
        className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center px-5 pb-[calc(min(83vw,44svh)*0.62)] pt-[clamp(0.5rem,3svh,2.5rem)] text-center sm:px-8 md:pb-[calc(min(41.67vw,58svh)*0.5)]"
      >
        {children}
      </section>

      {/* Painting along the bottom edge, fading into the page above. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[min(83vw,44svh)] md:h-[min(41.67vw,58svh)]"
      >
        {/* Phones get a closer, squarer painting; wider screens the full band. */}
        <picture>
          <source media="(min-width: 768px)" srcSet="/art/widow-offering-band.webp" />
          <img
            src="/art/widow-offering-phone.webp"
            alt=""
            className="size-full object-cover object-[50%_100%] md:object-[44%_100%]"
          />
        </picture>
        <div className="absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-[var(--paper)] to-transparent" />
      </div>
    </main>
  );
}
