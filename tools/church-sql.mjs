import { readFile, writeFile } from "node:fs/promises";
const schema = await readFile("supabase/churches.schema.sql", "utf8"),
  seed = await readFile("supabase/church-references.seed.sql", "utf8");
const sql =
  "-- CONSULTA COMPLETA / UJELAB / Fase 4\n-- Ejecutar UNA VEZ después de la fase 3. No agrega coordenadas ni publica iglesias.\n" +
  schema +
  "\n" +
  seed +
  "\ncommit;\n\n-- Resultado de la instalación: referencias originales y fichas del directorio.\nselect (select count(*) from public.ujelab_church_references) as referencias_del_censo,\n (select count(*) from public.ujelab_churches) as fichas_de_iglesias;\n";
await writeFile("supabase/migrations/202612150002_ujelab_churches.sql", sql);
console.log(
  "Consulta de fase 4 generada. Su ejecución remota corresponde al usuario.",
);
