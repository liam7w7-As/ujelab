import { build } from "esbuild";
import { runInNewContext } from "node:vm";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const result = await build({
  stdin: {
    contents:
      'export * from "./src/talentos/model";export {demoTalentApi,resetTalentDemo,demoTalentMember} from "./src/talentos/demo";',
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "cjs",
  logLevel: "error",
});
const values = new Map(),
  module = { exports: {} };
runInNewContext(result.outputFiles[0].text, {
  module,
  exports: module.exports,
  require: createRequire(import.meta.url),
  URL,
  URLSearchParams,
  structuredClone,
  crypto: { randomUUID },
  localStorage: {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, String(v)),
  },
  sessionStorage: {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, String(v)),
    removeItem: (k) => values.delete(k),
  },
  window: { dispatchEvent() {} },
  Event: class {
    constructor(n) {
      this.type = n;
    }
  },
});
const m = module.exports,
  plain = (v) => JSON.parse(JSON.stringify(v));
m.resetTalentDemo();
const member = m.demoTalentApi(),
  national = m.demoTalentApi("national"),
  district = m.demoTalentApi("district");
const catalog = await member.directory();
assert.equal(catalog.profiles.length, 6);
assert.ok(
  catalog.profiles.every(
    (p) => !("private" in p) && !("phone" in p) && !("user_id" in p),
  ),
);
assert.equal(
  catalog.profiles.filter((p) =>
    m.matches(p, { ...m.emptyFilters, query: "ENFERMERIA" }),
  ).length,
  1,
);
assert.equal(
  catalog.profiles.filter((p) =>
    m.matches(p, {
      ...m.emptyFilters,
      area: "agro",
      duration: "long",
      modality: "onsite",
    }),
  ).length,
  1,
);
assert.equal(
  catalog.profiles.filter((p) =>
    m.matches(p, { ...m.emptyFilters, area: "agro", duration: "short" }),
  ).length,
  0,
);
assert.equal(
  catalog.profiles.filter((p) =>
    m.matches(p, { ...m.emptyFilters, available: true }),
  ).length,
  5,
);
const f = {
  ...m.emptyFilters,
  query: "diseño gráfico",
  district: catalog.profiles[0].district_id,
  kind: "student",
  area: "tecnologia",
  duration: "short",
  modality: "remote",
  available: true,
};
assert.deepEqual(plain(m.readFilters(m.writeFilters(f))), plain(f));
assert.deepEqual(plain(m.skillList("Guitarra,  Enseñanza, Guitarra, ")), [
  "Guitarra",
  "Enseñanza",
]);
assert.equal(m.initials("María Antonia"), "MA");
const target = catalog.profiles[0],
  details = {
    title: "Jornada de ejemplo",
    description:
      "Buscamos coordinar una jornada comunitaria con jóvenes y apoyo de nuestro distrito.",
    requester_name: "Solicitante de ejemplo",
    requester_phone: "71111111",
    consent: true,
  },
  key = randomUUID();
const requestId = await member.send(target.id, details, key);
assert.equal(await member.send(target.id, details, key), requestId);
assert.equal((await member.requests()).length, 1);
await assert.rejects(
  () => member.send(target.id, details, randomUUID()),
  /abierta/,
);
const request = (await district.admin()).requests.find(
  (r) => r.id === requestId,
);
assert.ok(request);
await district.changeRequest(
  request.id,
  "coordinating",
  "Estamos conversando con ambas partes.",
  request.updated_at,
);
assert.equal((await member.requests())[0].status, "coordinating");
await assert.rejects(
  async () =>
    member.changeRequest(
      request.id,
      "cancelled",
      "",
      (await member.requests())[0].updated_at,
    ),
  /Solo/,
);
const p = {
    ...m.emptyProfile(target.district_id),
    display_name: "Mi perfil de prueba",
    profession: "Tecnología",
    area: "tecnologia",
    bio: "Me gustaría colaborar en proyectos comunitarios y ayudar con herramientas digitales.",
    skills: ["Soporte técnico"],
    durations: ["short"],
    public_consent: true,
  },
  contact = { phone: "70000000", contact_consent: true };
await member.save(p, contact, true);
let mine = await member.mine();
assert.equal(mine.status, "pending");
assert.ok(!(await member.directory()).profiles.some((x) => x.id === mine.id));
await assert.rejects(
  () => member.review(mine.id, "approve", "", mine.updated_at),
  /ámbito/,
);
await district.review(
  mine.id,
  "changes",
  "Amplía tu disponibilidad.",
  mine.updated_at,
);
mine = await member.mine();
assert.equal(mine.status, "changes");
assert.equal(mine.private.review_note, "Amplía tu disponibilidad.");
await member.save(
  { ...p, id: mine.id, updated_at: mine.updated_at },
  contact,
  true,
);
mine = await member.mine();
await district.review(mine.id, "approve", "", mine.updated_at);
mine = await member.mine();
assert.ok((await member.directory()).profiles.some((x) => x.id === mine.id));
await assert.rejects(
  () => member.send(mine.id, details, randomUUID()),
  /propio/,
);
await member.withdraw(mine.id, mine.updated_at);
mine = await member.mine();
assert.equal(mine.status, "paused");
assert.equal(mine.private.phone, "");
assert.equal(mine.public_consent, false);
assert.ok(!(await member.directory()).profiles.some((x) => x.id === mine.id));
await assert.rejects(
  () => national.review(mine.id, "approve", "", mine.updated_at),
  /enviados/,
);
const foreign = (await national.admin()).profiles.find(
  (p) => p.district_id !== target.district_id && p.status === "published",
);
await assert.rejects(
  () =>
    district.review(
      foreign.id,
      "hide",
      "Se revisará luego.",
      foreign.updated_at,
    ),
  /ámbito/,
);
m.resetTalentDemo();
assert.equal(await member.mine(), null);
assert.equal((await member.requests()).length, 0);
console.log(
  "Red de talentos: filtros combinados, enlaces, privacidad, perfiles, revisión, retiro y solicitudes de demostración verificados.",
);
