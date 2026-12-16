import type { Metadata } from "next";
import { parseSiteConfig } from "./site-config";
export const site = parseSiteConfig(
  process.env.NEXT_PUBLIC_UJELAB_SITE_URL,
  process.env.UJELAB_INDEXABLE,
  process.env.VERCEL_ENV,
);
export const siteTitle = "UJELAB | Juventud Los Amigos de Bolivia";
export const siteDescription =
  "Conoce la Unión Juventud Evangélica de los Amigos de Bolivia, nuestra identidad, comunidad y vocación de servicio. Descubre a nuestra juventud en el Observatorio.";
export function publicMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  const url = site.origin ? new URL(path, site.origin).href : undefined;
  return {
    title,
    description,
    ...(url ? { alternates: { canonical: url } } : {}),
    robots: { index: site.indexable, follow: true },
    openGraph: {
      title,
      description,
      siteName: "UJELAB",
      type: "website",
      locale: "es_BO",
      ...(url
        ? {
            url,
            images: [
              {
                url: new URL("/opengraph-image.png", site.origin!).href,
                width: 1200,
                height: 630,
                alt: "INELA y UJELAB · Conectados para servir",
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(url
        ? { images: [new URL("/opengraph-image.png", site.origin!).href] }
        : {}),
    },
  };
}
