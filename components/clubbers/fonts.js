import { Geist, Geist_Mono } from "next/font/google";

// Clubbers uses Geist; the rest of the site keeps Inter.
const geist = Geist({ subsets: ["latin"], display: "swap", variable: "--font-club" });
const geistMono = Geist_Mono({ subsets: ["latin"], display: "swap", variable: "--font-club-mono" });

export const clubbersType = `${geist.variable} ${geistMono.variable} clubbers-type`;
