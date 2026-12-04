import Link from "next/link";

export default function ForPromoters() {
  return (
    <section
      aria-labelledby="for-promoters-heading"
      className="relative z-10 border-y border-line bg-surface px-5 py-10 sm:px-8 text-ink"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-silver">For promoters</p>
          <h2 id="for-promoters-heading" className="mt-2 text-2xl tracking-[-0.03em] md:text-3xl">
            Run your night on SceneMates.
          </h2>
          <p className="mt-2 max-w-[60ch] text-sm leading-6 text-muted">
            Publish events, manage your guest list and check guests in at the door, all in one place.
          </p>
        </div>
        <Link
          href="/promoter"
          className="inline-flex min-h-12 w-full shrink-0 items-center justify-center rounded-full border border-silver bg-bg px-7 font-mono text-xs font-semibold uppercase tracking-[0.15em] text-ink transition hover:bg-surface md:w-auto"
        >
          Open promoter studio
        </Link>
      </div>
    </section>
  );
}
