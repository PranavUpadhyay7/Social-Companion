export default function FeaturedEvent({ total = 0, shown = 0 }) {
  return (
    <header className="mx-auto max-w-[1920px] px-5 pb-5 pt-6 sm:px-8 sm:pb-6 sm:pt-8 lg:px-10 lg:pt-8">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-silver">Events</p>
      <h1 className="mt-3 text-4xl font-medium leading-[0.95] tracking-[-0.045em] text-ink [text-wrap:balance] sm:text-6xl">
        Find your night.
      </h1>
      <p className="mt-4 max-w-[46ch] text-sm leading-6 text-muted sm:mt-5 sm:text-base sm:leading-7">
        Pick an event, see who else is going, and arrive with a crew.
        <span className="mt-3 block font-mono text-[11px] uppercase tracking-[0.14em] text-silver">
          {shown === total ? `${total} upcoming events` : `${shown} of ${total} upcoming events`}
        </span>
      </p>
    </header>
  );
}
