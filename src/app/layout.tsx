import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "An Infinite Garden for Karu 💐",
  description:
    "A little garden of tulips that grows with every click — a quiet, endless bouquet for Karu. Plant a flower wherever your heart wishes.",
  keywords: [
    "garden",
    "tulips",
    "flowers",
    "love",
    "bouquet",
    "interactive",
    "romantic",
    "for Karu",
  ],
  authors: [{ name: "made with love" }],
  icons: {
    icon: "/tulip-icon.svg",
    shortcut: "/tulip-icon.svg",
    apple: "/tulip-icon.svg",
  },
  openGraph: {
    title: "An Infinite Garden for Karu 💐",
    description:
      "A little garden of tulips that grows with every click — a quiet, endless bouquet for Karu.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "An Infinite Garden for Karu 💐",
    description:
      "A little garden of tulips that grows with every click — a quiet, endless bouquet for Karu.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0003",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Remove the Next.js dev tools floating indicator (the circular logo
            button that appears in dev mode). It looks like an "AI icon" and
            disturbs the romantic garden experience. This runs before React
            hydrates so the indicator never flashes on screen. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                function removeDevTools() {
                  document.querySelectorAll('nextjs-portal, nextjs-dev-tools-button, [data-nextjs-dev-tools-button]').forEach(function(el) {
                    el.remove();
                  });
                }
                removeDevTools();
                // The portal is added dynamically after hydration, so watch for it.
                var observer = new MutationObserver(function() {
                  removeDevTools();
                });
                observer.observe(document.documentElement, { childList: true, subtree: true });
                // Stop observing after 10s to avoid a permanent listener.
                setTimeout(function() { observer.disconnect(); }, 10000);
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
