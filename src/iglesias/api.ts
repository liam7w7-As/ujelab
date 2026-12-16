import { getClient } from "../auth/client";
import type {
  Church,
  ChurchAdminApi,
  ChurchDataset,
  ChurchInput,
  PublicChurch,
} from "./model";
export const churchColumns =
  "id,district_id,name,society_name,kind,department,municipality,address,schedule,description,latitude,longitude,maps_url,location_verified,status,reviewed_at,created_at,updated_at";
function client() {
  const c = getClient();
  if (!c)
    throw new Error("Abre la versión web para utilizar la administración.");
  return c;
}
async function readAll(table: string, columns: string) {
  const collected: unknown[] = [];
  for (let from = 0; ; from += 500) {
    const result = await client()
      .from(table)
      .select(columns)
      .order("id")
      .range(from, from + 499);
    if (result.error) throw result.error;
    collected.push(...result.data);
    if (result.data.length < 500) return collected;
  }
}
export function churchSetupMissing(error: unknown) {
  const message =
    error && typeof error === "object" && "message" in error
      ? String(error.message)
      : String(error);
  return /PGRST205|42P01|Could not find.*schema cache|relation .* does not exist|not find the table/i.test(
    message,
  );
}
export async function publicChurches(): Promise<PublicChurch[]> {
  return (await readAll("ujelab_public_churches", "*")) as PublicChurch[];
}
export const realChurchApi: ChurchAdminApi = {
  async load(): Promise<ChurchDataset> {
    const [churches, sources] = await Promise.all([
      readAll("ujelab_churches", churchColumns),
      readAll("ujelab_church_sources", "id,church_id,reference_key"),
    ]);
    return {
      churches: churches as Church[],
      sources: sources as ChurchDataset["sources"],
    };
  },
  async save(record: ChurchInput, referenceKeys: string[]) {
    const result = await client().rpc("ujelab_save_church", {
      p_record: record,
      p_reference_keys: referenceKeys,
    });
    if (result.error) throw result.error;
    if (!result.data) throw new Error("No se recibió la ficha guardada.");
    return result.data as Church;
  },
};
