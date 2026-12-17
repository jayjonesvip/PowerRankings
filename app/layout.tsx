import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import "./gameday.css";
import localFont from "next/font/local";

const display = localFont({
  variable: "--display-face",
  src: [
    {path:"./fonts/barlow-condensed-latin-900-normal.woff2",weight:"900"},
    {path:"./fonts/barlow-condensed-latin-900-italic.woff2",weight:"900",style:"italic"},
  ],
});
const body = localFont({
  variable: "--body-face",
  src: [
    {path:"./fonts/dm-sans-latin-400-normal.woff2",weight:"400"},
    {path:"./fonts/dm-sans-latin-700-normal.woff2",weight:"700"},
    {path:"./fonts/dm-sans-latin-800-normal.woff2",weight:"800"},
  ],
});

import { siteUrl } from "@/lib/site-url";
import { descriptions, pageMetadata } from "@/lib/seo";
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  ...pageMetadata("", "NFL, NBA, NHL & MLB Standings and Power Rankings | League Snapshot", descriptions.home),
  robots: { index: true, follow: true },
  icons: {
    icon: `${base}/league-snapshot-logo.png`,
    shortcut: `${base}/league-snapshot-logo.png`,
    apple: `${base}/league-snapshot-logo.png`,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <Script src="https://www.googletagmanager.com/gtag/js?id=G-T1B7S7LYEF" strategy="afterInteractive" />
      <Script id="google-analytics" strategy="afterInteractive">{`
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', 'G-T1B7S7LYEF');
      `}</Script>
      <body className="antialiased"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":`${siteUrl}#organization`,name:"League Snapshot",url:siteUrl,logo:{"@type":"ImageObject",url:`${siteUrl}league-snapshot-logo.png`}}, {"@type":"WebSite","@id":`${siteUrl}#website`,name:"League Snapshot",url:siteUrl,inLanguage:"en-US",publisher:{"@id":`${siteUrl}#organization`}}]}).replace(/</g,"\\u003c")}} />{children}</body>
    </html>
  );
}
