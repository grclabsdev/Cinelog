import { SerwistProvider } from "@serwist/turbopack/react";
import type { Metadata, Viewport } from "next";
import { Archivo, Geist, Geist_Mono } from "next/font/google";
import { PressPulse } from "@/components/layout/press-pulse";
import { DevSwCleanup } from "@/components/pwa/dev-sw-cleanup";
import { SwUpdatePrompt } from "@/components/pwa/sw-update-prompt";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Archivo({ variable: "--font-display", subsets: ["latin"], axes: ["wdth"] });

const isDev = process.env.NODE_ENV === "development";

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
  themeColor: "#100F0D",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a href="#conteudo" className="sr-only z-50 rounded-md bg-foreground px-4 py-2 text-background focus:not-sr-only focus:fixed focus:top-[calc(0.5rem+var(--safe-top))] focus:left-[calc(0.5rem+var(--safe-left))]">
          Pular para o conteúdo
        </a>
        {/* cacheOnNavigation desligado: páginas autenticadas nunca entram no cache (PRD §3.5). Sem SW em dev. */}
        <SerwistProvider swUrl="/serwist/sw.js" reloadOnOnline={false} cacheOnNavigation={false} disable={isDev}>
          {isDev && <DevSwCleanup />}
          {children}
          <PressPulse />
          <SwUpdatePrompt />
          <Toaster position="top-center" richColors offset={{ top: "calc(1.5rem + var(--safe-top))" }} mobileOffset={{ top: "calc(3.75rem + var(--safe-top))" }} />
        </SerwistProvider>
      </body>
    </html>
  );
}
