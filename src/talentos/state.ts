import { useCallback, useEffect, useState } from "react";
import { getClient } from "../auth/client";
import { useSession } from "../auth/SessionProvider";
import { demoTalentApi } from "./demo";
import { realTalentApi } from "./api";
import { Catalog, missingSchema } from "./model";
const demoApi = demoTalentApi();
export function useTalentDirectory(demo: boolean) {
  const auth = useSession(),
    [data, setData] = useState<Catalog>({ profiles: [] }),
    [state, setState] = useState<
      "loading" | "ready" | "setup" | "error" | "local"
    >("loading");
  const reload = useCallback(async () => {
    try {
      if (!demo && !getClient()) {
        setState("local");
        return;
      }
      setData(await (demo ? demoApi : realTalentApi).directory());
      setState("ready");
    } catch (e) {
      setState(missingSchema(e) ? "setup" : "error");
    }
  }, [demo]);
  useEffect(() => {
    void reload();
    const read = () => void reload();
    window.addEventListener("focus", read);
    window.addEventListener("storage", read);
    window.addEventListener("ujelab:demo-talentos", read);
    return () => {
      window.removeEventListener("focus", read);
      window.removeEventListener("storage", read);
      window.removeEventListener("ujelab:demo-talentos", read);
    };
  }, [reload, auth.session?.user.id]);
  return { data, state, reload, api: demo ? demoApi : realTalentApi };
}
export function rememberTalentReturn(
  target: "red" | "profile" | "requests",
  id?: string,
) {
  try {
    sessionStorage.setItem(
      "ujelab-return",
      target === "profile"
        ? "talento-perfil"
        : target === "requests"
          ? "talento-solicitudes"
          : "talentos",
    );
    if (id) sessionStorage.setItem("ujelab-talent-selected", id);
  } catch {}
}
