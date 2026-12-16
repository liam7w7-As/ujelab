import { writeFile, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const modulePath = createRequire(import.meta.url).resolve('@oai/artifact-tool')
const { FileBlob, SpreadsheetFile } = await import(pathToFileURL(modulePath).href)
const input = process.argv[2]
const book = await SpreadsheetFile.importXlsx(await FileBlob.load(input))
const [headers, ...raw] = book.worksheets.getItem('DATOS').getUsedRange(true).values
const normalize = (v) =>
  String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
const clean = (v) =>
  String(v ?? '')
    .trim()
    .replace(/\s+/g, ' ') || 'Sin dato'
const rows = raw.filter((r) => r.some((v) => clean(v) !== 'Sin dato')).map((r) => r.map(clean))
assert.equal(headers.length, 22)
assert.equal(rows.length, 816)
const existing = JSON.parse(await readFile(new URL('../src/censo.json', import.meta.url), 'utf8'))
const labels = new Map()
for (const list of [existing.districts, existing.areas, ...Object.values(existing.global)]) {
  for (const { name } of list) if (name !== 'Otras respuestas agrupadas') labels.set(normalize(name), name)
}
labels.set('no tiene distrito', 'Sin distrito')
labels.set('no tiene departamento', 'Sin departamento')
labels.set('miembro provicional', 'Miembro provisional')

const dictionaries = headers.map((_, i) => {
  const seen = new Map()
  for (const row of rows) {
    const value = row[i],
      key = normalize(value)
    if (!seen.has(key)) seen.set(key, labels.get(key) ?? value)
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
})
const indices = dictionaries.map((list) => new Map(list.map((s, i) => [normalize(s), i])))
indices[2].set('no tiene distrito', indices[2].get('sin distrito'))
indices[3].set('no tiene departamento', indices[3].get('sin departamento'))
indices[7].set('miembro provicional', indices[7].get('miembro provisional'))
const frequencies = new Map()
for (const row of rows) {
  const vector = row.map((s, i) => {
    const code = indices[i].get(normalize(s))
    assert.ok(Number.isInteger(code), 'Categoría sin asignar en ' + headers[i])
    return code
  })
  const key = vector.join(',')
  if (frequencies.has(key)) frequencies.get(key)[0]++
  else frequencies.set(key, [1, ...vector])
}
const content = {
  version: 1,
  sourceHash: createHash('sha256')
    .update(await readFile(input))
    .digest('hex'),
  total: rows.length,
  headers,
  dictionaries,
  frequencies: [...frequencies.values()],
}
assert.equal(
  content.frequencies.reduce((s, v) => s + v[0], 0),
  816,
)
await writeFile(new URL('../src/observatorio/respuestas.json', import.meta.url), JSON.stringify(content) + '\n')
console.log(
  JSON.stringify({
    responses: content.total,
    dimensions: headers.length,
    combinations: frequencies.size,
    categories: dictionaries.map((d, i) => ({ field: i, categories: d.length })),
    contactPatterns: rows.reduce((n, r) => n + r.filter((s) => /@|\b[67]\d{7}\b/.test(s)).length, 0),
  }),
)
