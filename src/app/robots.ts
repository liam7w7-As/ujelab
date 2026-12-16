import type { MetadataRoute } from "next";
import { site } from "../seo";
export const dynamic = "force-static";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: site.indexable
      ? { userAgent: "*", allow: "/" }
      : { userAgent: "*", disallow: "/" },
    ...(site.origin && site.indexable
      ? { sitemap: new URL("/sitemap.xml", site.origin).href }
      : {}),
  };
}
