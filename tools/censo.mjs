// Genera estadísticas en local. El libro y sus filas nunca se copian a la web.
import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const modulePath = createRequire(import.meta.url).resolve('@oai/artifact-tool')
const { FileBlob, SpreadsheetFile } = await import(pathToFileURL(modulePath).href)
const book = await SpreadsheetFile.importXlsx(await FileBlob.load(process.argv[2]))
const [header, ...records] = book.worksheets.getItem('DATOS').getUsedRange(true).values
const normalize = (x) =>
  String(x ?? '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
const rows = records.filter((row) => row.some((c) => normalize(c))).map((row) => row.map(normalize))
assert.equal(header.length, 22)
assert.equal(normalize(header[2]), 'DISTRITO')
assert.equal(normalize(header[21]), 'PREDISPOSICION')
const districts = [
  'El Alto',
  'Cordillera',
  'La Paz',
  'Península',
  'Cochabamba',
  'Santa Cruz',
  'Nor Yungas',
  'Sud Yungas',
  'Frontera',
  'Asunta',
  'Altiplano Sud',
  'Alto Beni',
  'Lago Norte',
  'Pacajes',
  'Camacho',
  'Sin distrito',
]
const departments = ['La Paz', 'Cochabamba', 'Santa Cruz', 'Oruro', 'Sin departamento']
const topics = {
  edad: [0, ['11 - 14 años', '15 - 17 años', '18 - 24 años', '25 - 29 años', '30+ años', 'Sin dato']],
  genero: [1, ['Femenino', 'Masculino']],
  formacion: [
    13,
    [
      'Secundaria/Bachillerato',
      'Universitario (en proceso)',
      'Técnico medio/superior',
      'Licenciatura',
      'Primaria (completa/incompleta)',
      'Posgrado (especialización, maestría, doctorado)',
      'Ninguno',
      'No tiene',
    ],
  ],
  trabajo: [
    11,
    ['Desempleado', 'Apoyo a negocio familiar', 'Empleado', 'Emprendedor', 'Comerciante', 'No tiene'],
  ],
  talentos: [
    16,
    [
      'Música/Canto',
      'Artes manuales',
      'Organización',
      'Comunicación',
      'Idiomas',
      'Tecnología',
      'Otros',
      'No tiene',
    ],
  ],
  dones: [
    15,
    [
      'Aún no lo descubrí',
      'Servicio',
      'Liderazgo',
      'Enseñanza',
      'Exhortación',
      'Misericordia',
      'Hospitalidad',
      'Intercesión',
      'Otros',
      'No tiene',
    ],
  ],
  membresia: [7, ['Miembro pleno', 'Miembro provisional', 'Miembro nuevo', 'No tiene']],
  teologia: [9, ['Sí', 'En proceso', 'No', 'No tiene']],
  espiritual: [19, ['Estudio bíblico', 'Vigilias', 'Misiones', 'Evangelismo', 'Oración', 'Ayuno', 'No tiene']],
  social: [
    20,
    ['Ayuda social', 'Eventos sociales (actividades)', 'Acción de gracias', 'Confraternización', 'No tiene'],
  ],
  servicio: [21, ['Corto plazo', 'Mediano plazo', 'Largo plazo', 'No tiene']],
  administrativa: [18, ['Voluntariado', 'Asistencia a eventos', 'Planificación', 'No tiene']],
}
const synonyms = {
  'MIEMBRO PROVISIONAL': 'MIEMBRO PROVICIONAL',
  'SIN DISTRITO': 'NO TIENE DISTRITO',
  'SIN DEPARTAMENTO': 'NO TIENE DEPARTAMENTO',
}
function counts(list, idx, labels, group = false) {
  const parts = labels
    .map((name) => {
      const key = synonyms[normalize(name)] ?? normalize(name)
      return { name, n: list.filter((row) => row[idx] === key).length }
    })
    .filter((d) => d.n > 0)
  assert.equal(
    parts.reduce((s, d) => s + d.n, 0),
    list.length,
    'Revisar categorías en ' + header[idx],
  )
  if (!group) return parts
  // Una categoría pequeña se combina al menos con otra. No publicar cruces individuales.
  const safe = parts.filter((d) => d.n >= 5)
  const hidden = parts.filter((d) => d.n < 5)
  if (hidden.length && safe.length && (hidden.length === 1 || hidden.reduce((s, d) => s + d.n, 0) < 5)) {
    const smallest = safe.reduce((a, b) => (a.n < b.n ? a : b))
    safe.splice(safe.indexOf(smallest), 1)
    hidden.push(smallest)
  }
  if (hidden.length) safe.push({ name: 'Otras respuestas agrupadas', n: hidden.reduce((s, d) => s + d.n, 0) })
  return safe.length > 1 && safe.every((d) => d.n >= 5) ? safe : []
}
const summary = (list) =>
  Object.fromEntries(
    Object.entries(topics).map(([id, [index, labels]]) => [id, counts(list, index, labels, true)]),
  )
const data = {
  total: rows.length,
  areas: counts(rows, 3, departments),
  global: summary(rows),
  districts: counts(rows, 2, districts).map(({ name, n }) => {
    const stats = n >= 10 ? summary(rows.filter((row) => row[2] === normalize(name))) : null
    return { name, n, stats: stats && Object.values(stats).some((list) => list.length) ? stats : null }
  }),
}
await writeFile(new URL('../src/censo.json', import.meta.url), JSON.stringify(data, null, 2) + '\n')
console.log('Respuestas', data.total, 'Distritos con desglose', data.districts.filter((d) => d.stats).length)
