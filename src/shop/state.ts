import { useCallback, useEffect, useState } from "react";
import { useSession } from "../auth/SessionProvider";
import { getClient } from "../auth/client";
import { demoShopApi } from "./demo";
import { realShopApi, publicCatalog } from "./api";
import {
  Catalog,
  CartLine,
  initialSettings,
  readCart,
  shopMissing,
} from "./model";
const demoApi = demoShopApi();
export function useCatalog(demo: boolean) {
  const auth = useSession(),
    [data, setData] = useState<Catalog>({
      products: [],
      categories: [],
      settings: initialSettings,
    }),
    [state, setState] = useState<
      "loading" | "ready" | "setup" | "error" | "local"
    >("loading");
  const reload = useCallback(async () => {
    try {
      if (!demo && !getClient()) {
        setState("local");
        return;
      }
      const value = await (demo ? demoApi.catalog() : publicCatalog());
      setData(value);
      setState("ready");
    } catch (e) {
      setState(shopMissing(e) ? "setup" : "error");
    }
  }, [demo]);
  useEffect(() => {
    void reload();
    const update = () => void reload();
    window.addEventListener("focus", update);
    window.addEventListener("storage", update);
    window.addEventListener("ujelab:demo-shop", update);
    return () => {
      window.removeEventListener("focus", update);
      window.removeEventListener("storage", update);
      window.removeEventListener("ujelab:demo-shop", update);
    };
  }, [reload, auth.session?.user.id]);
  return { data, state, reload, api: demo ? demoApi : realShopApi };
}
export function useCart(demo: boolean) {
  const key = demo ? "ujelab-shop-demo-cart-v1" : "ujelab-shop-cart-v1";
  const [lines, setLines] = useState<CartLine[]>([]),
    [ready, setReady] = useState(false),
    [storageError, setStorageError] = useState("");
  useEffect(() => {
    try {
      setLines(readCart(JSON.parse(localStorage.getItem(key) ?? "[]")));
    } catch {}
    setReady(true);
  }, [key]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(key, JSON.stringify(lines));
      setStorageError("");
    } catch {
      setStorageError(
        "El carrito se conservará mientras mantengas esta página abierta.",
      );
    }
  }, [lines, ready, key]);
  return { lines, setLines, ready, storageError };
}
const requests = new Map<string, { id: string; signature: string }>();
export function requestKey(userId: string, lines: CartLine[]) {
  const key = "ujelab-shop-request-" + userId,
    signature = JSON.stringify(lines);
  try {
    const old = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (old?.signature === signature && typeof old.id === "string")
      return old.id;
    const cached = requests.get(key);
    const id =
      cached?.signature === signature ? cached.id : crypto.randomUUID();
    requests.set(key, { id, signature });
    sessionStorage.setItem(key, JSON.stringify({ id, signature }));
    return id;
  } catch {
    const old = requests.get(key);
    if (old?.signature === signature) return old.id;
    const id = crypto.randomUUID();
    requests.set(key, { id, signature });
    return id;
  }
}
export function clearRequestKey(userId: string) {
  requests.delete("ujelab-shop-request-" + userId);
  try {
    sessionStorage.removeItem("ujelab-shop-request-" + userId);
  } catch {}
}
export function rememberShopReturn() {
  try {
    sessionStorage.setItem("ujelab-return", "shop");
  } catch {}
}
