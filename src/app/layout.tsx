import type { Metadata, Viewport } from "next";
import "./portal.css";
import "./home.css";
import "./observatory.css";
import "./account.css";
import "./admin.css";
import "leaflet/dist/leaflet.css";
import "./churches.css";
import "./shop.css";
import "./talents.css";
import "./status.css";
import "./gallery.css";
import "./charts.css";
import "./presentation.css";
import "./organization.css";
import SessionProvider from "../auth/SessionProvider";
import SkipToContent from "../components/SkipToContent";
import { site, siteTitle, siteDescription } from "../seo";

export const metadata: Metadata = {
  title: siteTitle,
  description: siteDescription,
  applicationName: "UJELAB",
  ...(site.origin ? { metadataBase: new URL(site.origin) } : {}),
  icons: { icon: [{ url: "/icon.png", type: "image/png", sizes: "64x64" }] },
  robots: { index: site.indexable, follow: true },
};
export const viewport: Viewport = {
  themeColor: "#102e52",
  colorScheme: "light",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-BO">
      <body>
        <SkipToContent />
        {site.origin && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: "UJELAB",
                alternateName:
                  "Unión Juventud Evangélica de los Amigos de Bolivia",
                url: site.origin,
                inLanguage: "es-BO",
              }).replace(/</g, "\\u003c"),
            }}
          />
        )}
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
