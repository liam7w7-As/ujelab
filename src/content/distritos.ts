// Organización confirmada por el responsable de UJELAB. La numeración es de
// presentación; los identificadores de las respuestas históricas no cambian.
const names = [
  "Península",
  "Cordillera",
  "La Paz",
  "Frontera",
  "Sud Yungas",
  "El Alto",
  "Asunta",
  "Nor Yungas",
  "Pacajes",
  "Altiplano Sud",
  "Camacho",
  "Caranavi",
  "Lago Norte",
  "Alto Beni",
  "Santa Cruz",
  "Cochabamba",
] as const;

export const districtCatalog = names.map((name, index) => ({
  name,
  label: name === "Asunta" ? "La Asunta" : name,
  number: index + 1,
  reported: name !== "Caranavi",
  slug: name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll(" ", "-"),
}));
export const unreportedDistricts = districtCatalog.filter(
  (district) => !district.reported,
);
export const districtDataMessage =
  "Este distrito no remitió datos para esta edición. Su población y sus indicadores están pendientes de información.";
export const isUnreportedDistrict = (name: string) =>
  unreportedDistricts.some((district) => district.name === name);
