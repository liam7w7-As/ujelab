import { useCallback, useEffect, useState } from "react";
import { useSession } from "../auth/SessionProvider";
import { churchSetupMissing, publicChurches } from "./api";
import { getClient } from "../auth/client";
import { publicDemoChurches } from "./demo";
import { demoApi } from "../admin/demo";
import { ChurchFilters, PublicChurch } from "./model";
import references from "./referencias.json";
const aliases = new Map(references.map((r) => [r.key, r.label]));
const withAliases = (rows: PublicChurch[]) =>
  rows.map((c) => ({
    ...c,
    aliases: c.reference_keys.map((key) => aliases.get(key) ?? ""),
  }));
export const initialFilters: ChurchFilters = {
  query: "",
  district: "",
  department: "",
  kind: "",
  view: "references",
};
export function useDirectory(demo: boolean) {
  const auth = useSession(),
    [churches, setChurches] = useState<PublicChurch[]>([]),
    [status, setStatus] = useState<
      "loading" | "ready" | "pending" | "error" | "local"
    >("loading");
  const [districts, setDistricts] = useState<
    { id: string; name: string; slug: string; status: string }[]
  >([]);
  const load = useCallback(async () => {
    try {
      if (demo) {
        const data = await demoApi("national").load();
        setChurches(withAliases(publicDemoChurches(data.districts)));
        setDistricts(data.districts);
        setStatus("ready");
        return;
      }
      if (!getClient()) {
        setStatus("local");
        return;
      }
      setChurches(withAliases(await publicChurches()));
      setStatus("ready");
    } catch (error) {
      setStatus(churchSetupMissing(error) ? "pending" : "error");
    }
  }, [demo]);
  useEffect(() => {
    void load();
    window.addEventListener("focus", load);
    window.addEventListener("storage", load);
    window.addEventListener("ujelab:demo-churches", load);
    return () => {
      window.removeEventListener("focus", load);
      window.removeEventListener("storage", load);
      window.removeEventListener("ujelab:demo-churches", load);
    };
  }, [load]);
  return {
    churches,
    status,
    districts: demo ? districts : auth.districts,
    reload: load,
  };
}
export function readChurchFilters(search: string): ChurchFilters {
  const p = new URLSearchParams(search);
  return {
    query: (p.get("q") ?? "").slice(0, 180),
    district: p.get("distrito") ?? "",
    department: p.get("departamento") ?? "",
    kind: p.get("tipo") ?? "",
    view: p.get("ver") === "verified" ? "verified" : "references",
  };
}
export function writeChurchFilters(f: ChurchFilters, selected = "") {
  const p = new URLSearchParams();
  if (f.query) p.set("q", f.query);
  if (f.district) p.set("distrito", f.district);
  if (f.department) p.set("departamento", f.department);
  if (f.kind) p.set("tipo", f.kind);
  if (f.view === "verified") p.set("ver", "verified");
  if (selected) p.set("iglesia", selected);
  return p.size ? "?" + p.toString() : "";
}
