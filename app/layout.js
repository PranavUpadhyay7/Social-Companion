import Navbar from "@/components/layout/Navbar";
import { EventActivityProvider } from "@/components/social/EventActivityProvider";
import { auth } from "@/auth";
import { Inter, JetBrains_Mono, Cormorant_Garamond } from "next/font/google";
import "./globals.css";

// Self-hosted web fonts, so type looks identical on macOS, Windows, iOS and Android.
const sans = Inter({ subsets: ["latin"], display: "swap", variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], display: "swap", variable: "--font-mono" });
const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], display: "swap", variable: "--font-serif" });

export const metadata = {
  title: "SceneMates",
  description: "Find your people. Pick your party. Go together.",
};

export default async function RootLayout({ children }) {
  const session = await auth().catch(() => null);
  const navbarUser = session?.user
    ? { name: session.user.name, image: session.user.image }
    : null;

  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${serif.variable}`}>
      <body className="antialiased">
        <EventActivityProvider authenticated={Boolean(session?.user)}>
          <Navbar user={navbarUser} />
          {children}
        </EventActivityProvider>
      </body>
    </html>
  );
}
