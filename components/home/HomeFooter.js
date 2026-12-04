import Link from "next/link";

const links = [
  { label: "Events", href: "/events" },
  { label: "Clubbers", href: "/clubbers" },
  { label: "Groups", href: "/groups" },
  { label: "Promoter studio", href: "/promoter" },
];

export default function HomeFooter() {
  return (
    <footer className="border-t border-line px-5 py-10 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xl font-medium tracking-[-0.045em] text-ink">SceneMates</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-11 items-center font-mono text-[11px] font-medium uppercase tracking-[0.13em] text-muted transition hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
