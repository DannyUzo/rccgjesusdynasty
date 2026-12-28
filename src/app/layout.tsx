import type { Metadata } from "next";
import { Suspense } from "react";
import { Bricolage_Grotesque, Figtree, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const bricolage = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const figtree = Figtree({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RCCG Jesus Dynasty (The Royal House) — YP15 Church Hub",
  description:
    "RCCG Jesus Dynasty (The Royal House), Youth Province 15 near FUNAAB Gate, Abeokuta. Worship, warmth, Word — mark Sunday attendance, track your church streak, browse Sunday pictures, listen to sermons, and give.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${figtree.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-[#1E063B] selection:bg-purple-200 selection:text-[#1E063B]">
        <ConvexClientProvider>
          <Suspense fallback={<div className="h-20 bg-[#1E063B]" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1 pb-20 md:pb-0">
            <Suspense
              fallback={
                <div className="min-h-[60vh] flex items-center justify-center text-sm text-purple-900/60">
                  Loading...
                </div>
              }
            >
              {children}
            </Suspense>
          </main>
          <Suspense fallback={null}>
            <Footer />
          </Suspense>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
