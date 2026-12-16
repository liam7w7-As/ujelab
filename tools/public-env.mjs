import { readFileSync } from "node:fs";
export const names = [
  "NEXT_PUBLIC_UJELAB_SUPABASE_URL",
  "NEXT_PUBLIC_UJELAB_SUPABASE_PUBLISHABLE_KEY",
];
export function publicEnvironment() {
  const config = {};
  for (const file of [
    ".env",
    ".env.production",
    ".env.local",
    ".env.production.local",
  ]) {
    try {
      for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
        const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
        if (match && names.includes(match[1]))
          config[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
      }
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
  }
  for (const name of names)
    if (process.env[name] !== undefined) config[name] = process.env[name];
  const key = config[names[1]] ?? "",
    url = config[names[0]] ?? "";
  if (!!key !== !!url)
    throw new Error("Configura la URL y la clave pública de UJELAB juntas.");
  if (url && !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url))
    throw new Error("La URL debe pertenecer al proyecto Supabase de UJELAB.");
  if (key && !key.startsWith("sb_publishable_")) {
    let role = "";
    try {
      role = JSON.parse(
        Buffer.from(key.split(".")[1], "base64url").toString(),
      ).role;
    } catch {}
    if (role !== "anon")
      throw new Error(
        "Solo se permite una clave publishable o anon. No incluyas claves secretas.",
      );
  }
  return Object.fromEntries(
    names.map((name) => [
      "process.env." + name,
      JSON.stringify(config[name] ?? ""),
    ]),
  );
}
