import { SerwistProvider } from "@serwist/turbopack/react";
import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { SwUpdatePrompt } from "@/components/pwa/sw-update-prompt";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"], weight: ["600", "700", "800"] });

export const metadata: Metadata = {
  applicationName: "CineLog",
  title: { default: "CineLog", template: "%s · CineLog" },
  description: "Seu diário pessoal de filmes e séries.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "CineLog" },
  formatDetection: { telephone: false },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  robots: { index: false, follow: false }, // produto privado
};

export const viewport: Viewport = {
  themeColor: "#0D0E12",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SerwistProvider swUrl="/serwist/sw.js" reloadOnOnline={false}>
          {children}
          <SwUpdatePrompt />
          <Toaster position="top-center" richColors />
        </SerwistProvider>
      </body>
    </html>
  );
}
