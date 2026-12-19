import type React from "react"
import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import "./globals.css"
import { Providers } from "@/components/providers"
import { InAppBrowserDetector } from "@/components/in-app-browser-detector"
import { SITE } from "@/lib/site"

const inter = localFont({
  src: [
    { path: "./fonts/Inter-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Inter-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Inter-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "./fonts/Inter-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-inter",
  display: "swap",
})

const interDisplay = localFont({
  src: [
    { path: "./fonts/InterDisplay-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "./fonts/InterDisplay-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/InterDisplay-Black.woff2", weight: "800", style: "normal" },
    { path: "./fonts/InterDisplay-Black.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-inter-display",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.title,
    template: `%s · ${SITE.fullName}`,
  },
  description: SITE.description,
  applicationName: SITE.fullName,
  openGraph: {
    type: "website",
    locale: "mn_MN",
    url: SITE.url,
    siteName: SITE.fullName,
    title: SITE.title,
    description: SITE.description,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.title,
    description: SITE.description,
  },
}

export const viewport: Viewport = {
  themeColor: "#0A0B0D",
  colorScheme: "dark",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="mn"
      className={`dark ${inter.variable} ${interDisplay.variable} antialiased`}
      suppressHydrationWarning
    >
      <body className="font-sans bg-background text-foreground">
        <Providers>
          <InAppBrowserDetector />
          {children}
        </Providers>
      </body>
    </html>
  )
}
