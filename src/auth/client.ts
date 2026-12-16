import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { boundedFetch } from "./fetch";
const fetchWithTimeout = boundedFetch();

const url = process.env.NEXT_PUBLIC_UJELAB_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_UJELAB_SUPABASE_PUBLISHABLE_KEY ?? "";
export const backendConfigured = !!url && !!key;
export const backendUrl = url;
let client: SupabaseClient | null = null;
export function getClient() {
  if (
    typeof window === "undefined" ||
    window.location.protocol === "file:" ||
    !backendConfigured
  )
    return null;
  if (!client) {
    let legacyRole = "";
    try {
      legacyRole = JSON.parse(
        atob(key.split(".")[1].replaceAll("-", "+").replaceAll("_", "/")),
      ).role;
    } catch {}
    if (!key.startsWith("sb_publishable_") && legacyRole !== "anon")
      throw new Error("Solo se admite la clave pública de UJELAB.");
    client = createClient(url, key, {
      global: { fetch: fetchWithTimeout },
      auth: {
        flowType: "pkce",
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
        storageKey: "ujelab-" + new URL(url).hostname + "-auth",
      },
    });
  }
  return client;
}
export function authRedirect(path: string) {
  if (window.location.protocol === "file:")
    throw new Error(
      "Abre UJELAB desde la dirección web local para utilizar las cuentas.",
    );
  return new URL(path, window.location.origin).href;
}
export async function providerSettings() {
  if (!backendConfigured) return { google: false, email: false };
  const response = await fetchWithTimeout(url + "/auth/v1/settings", {
    headers: { apikey: key },
  });
  if (!response.ok)
    throw new Error("No se pudo consultar la conexión de UJELAB.");
  const body = await response.json();
  return { google: !!body.external?.google, email: !!body.external?.email };
}
