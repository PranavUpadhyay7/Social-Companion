"use client";

// Animated footer, adapted from a 21st.dev footer. This project is plain JS with
// no shadcn, so it uses the site's own colour tokens, framer-motion (already
// installed) and only links to pages that exist.

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";

const footerLinks = [
  {
    label: "Explore",
    links: [
      { title: "Events", href: "/events" },
      { title: "Clubbers", href: "/clubbers" },
      { title: "Groups", href: "/groups" },
    ],
  },
  {
    label: "Hosts",
    links: [
      { title: "Promoter studio", href: "/promoter" },
      { title: "Door check-in", href: "/door" },
    ],
  },
  {
    label: "Account",
    links: [
      { title: "Log in", href: "/auth" },
      { title: "Settings", href: "/settings" },
    ],
  },
];

function AnimatedContainer({ className, delay = 0.1, children }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ filter: "blur(4px)", y: -8, opacity: 0 }}
      whileInView={{ filter: "blur(0px)", y: 0, opacity: 1 }}
      viewport={{ once: true }}
      transition={{ delay, duration: 0.8 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function Footer() {
  return (
    <footer className="relative w-full border-t border-line bg-[radial-gradient(35%_128px_at_50%_0%,rgba(236,239,243,0.08),transparent)]">
      <div className="absolute left-1/2 top-0 h-px w-1/3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-silver/30 blur" />

      <div className="mx-auto grid w-full max-w-[1920px] gap-6 px-5 py-8 sm:gap-8 sm:px-8 sm:py-10 lg:px-10 lg:py-14 xl:grid-cols-3">
        <AnimatedContainer className="space-y-2 sm:space-y-4">
          <p className="text-xl font-medium tracking-[-0.045em] text-ink">SceneMates</p>
          <p className="max-w-[36ch] text-[13px] leading-5 text-muted sm:text-sm sm:leading-6">
            Find your people. Pick your party. Go together.
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            © {new Date().getFullYear()} SceneMates
          </p>
        </AnimatedContainer>

        <nav aria-label="Footer" className="grid grid-cols-3 gap-4 sm:gap-8 xl:col-span-2">
          {footerLinks.map((section, index) => (
            <AnimatedContainer key={section.label} delay={0.1 + index * 0.1}>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-silver">{section.label}</h3>
              <ul className="mt-2 space-y-0 text-[13px] text-muted sm:mt-3 sm:space-y-1 sm:text-sm">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-10 items-center transition-colors sm:min-h-11 duration-300 hover:text-ink"
                    >
                      {link.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </AnimatedContainer>
          ))}
        </nav>
      </div>
    </footer>
  );
}

export default Footer;
