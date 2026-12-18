import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono, Instrument_Serif } from "next/font/google";
import Script from "next/script";
import { Curtain } from "@/components/fx";
import "./globals.css";

// Archivo's width axis gives wide skate-deck display type and normal body from one family.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

// Plex Mono is for measured values and labels only.
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

// Instrument Serif is the human voice against Archivo's machine voice: italic words inside
// heavy sans headlines (the Lando Norris-style contrast).
const serif = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Bhavya Garg",
  description: "AI that senses the physical world, and systems fast enough to act on it.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="night"
      suppressHydrationWarning
      className={`${archivo.variable} ${plexMono.variable} ${serif.variable} antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Curtain />
        {/* apply the saved theme before hydration so Recruiter mode doesn't flash the city */}
        <Script id="theme" strategy="beforeInteractive">
          {`try{var t=localStorage.getItem("theme");if(t==="day"||t==="night")document.documentElement.dataset.theme=t}catch(e){}`}
        </Script>
      </body>
    </html>
  );
}
