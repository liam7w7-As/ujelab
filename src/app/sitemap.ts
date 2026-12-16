import type { MetadataRoute } from "next";
import { site } from "../seo";
import { publicRoutes } from "../site-config";
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  return site.indexable && site.origin
    ? publicRoutes.map((path) => ({ url: new URL(path, site.origin!).href }))
    : [];
}
