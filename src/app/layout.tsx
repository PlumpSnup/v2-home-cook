import type { Metadata, Viewport } from "next";
import { Inter, Young_Serif } from "next/font/google";
import { CartBar } from "@/components/cart/CartBar";
import { CartProvider } from "@/components/cart/CartProvider";
import { Header } from "@/components/Header";
import { SiteFooter } from "@/components/SiteFooter";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";
import { missingEnv } from "@/lib/env";
import { siteUrl } from "@/lib/format";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
// Headings: a chunky, friendly serif in the style of Recoleta (which needs a paid licence).
const youngSerif = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--font-young-serif" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${APP_NAME} — ${APP_TAGLINE}`, template: `%s · ${APP_NAME}` },
  description: APP_TAGLINE,
  // Preview card when the link is shared (WhatsApp, Instagram, texts). Cook and dish pages set their own photo.
  openGraph: {
    type: "website",
    siteName: APP_NAME,
    title: `${APP_NAME} — ${APP_TAGLINE}`,
    description: APP_TAGLINE,
    images: [{ url: "/og-home.jpg", width: 1200, height: 630, alt: `${APP_NAME}: a table of home-cooked dishes` }],
  },
  twitter: { card: "summary_large_image", images: ["/og-home.jpg"] },
};

export const viewport: Viewport = {
  themeColor: "#f2e8cf",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const missing = missingEnv();
  return (
    <html lang="en" className={`${inter.variable} ${youngSerif.variable}`}>
      <body className="min-h-dvh font-sans antialiased">
        <noscript>
          <style>{`[data-reveal] .reveal { opacity: 1 !important; }`}</style>
        </noscript>
        {missing.length > 0 ? (
          <SetupNeeded missing={missing} />
        ) : (
          <CartProvider>
            <Header />
            <main className="mx-auto w-full max-w-5xl px-4 pb-24">{children}</main>
            <SiteFooter />
            <CartBar />
          </CartProvider>
        )}
      </body>
    </html>
  );
}

function SetupNeeded({ missing }: { missing: string[] }) {
  return (
    <main className="mx-auto max-w-md px-4 pt-20">
      <h1 className="font-display text-2xl font-semibold">Almost there — setup needed</h1>
      <p className="mt-2 text-muted">
        {APP_NAME} can’t connect to its database yet. Add these environment variables (on Vercel: Settings → Environment
        Variables), then redeploy:
      </p>
      <ul className="card mt-4 divide-y divide-line font-mono text-sm">
        {missing.map((name) => (
          <li key={name} className="px-4 py-3">
            {name}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted">
        DATABASE_URL is added for you when you connect a Neon database in Vercel → Storage. For AUTH_SECRET, use any long
        random text (e.g. from generate-secret.vercel.app/32).
      </p>
    </main>
  );
}
