export const publicRoutes = [
  "/",
  "/observatorio/",
  "/iglesias/",
  "/shop/",
  "/talentos/",
] as const;
export function parseSiteConfig(value = "", indexable = "", deployment = "") {
  let origin: string | null = null;
  if (value.trim()) {
    const url = new URL(value.trim());
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      url.port ||
      /^(localhost|127\.0\.0\.1)$/i.test(url.hostname)
    )
      throw new Error(
        "NEXT_PUBLIC_UJELAB_SITE_URL debe ser el origen HTTPS público, sin rutas ni parámetros.",
      );
    origin = url.origin;
  }
  if (indexable && !["true", "false"].includes(indexable))
    throw new Error("UJELAB_INDEXABLE admite true o false.");
  if (indexable === "true" && !origin)
    throw new Error(
      "Define NEXT_PUBLIC_UJELAB_SITE_URL antes de habilitar la indexación.",
    );
  return {
    origin,
    indexable: !!origin && indexable === "true" && deployment !== "preview",
  };
}
