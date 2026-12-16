import raw from './censo.json'
import { UsersRound, GraduationCap, Sparkles, Church, HeartHandshake, BookOpen } from 'lucide-react'

export type Topic = keyof typeof raw.global
export type Point = { name: string; n: number }
export type Summary = Record<Topic, Point[]>
export type District = Point & { stats: Summary | null }
export const data: { total: number; areas: Point[]; districts: District[]; global: Summary } = raw
export const names: Record<Topic, string> = {
  edad: 'Rangos de edad',
  genero: 'Distribución por género',
  formacion: 'Nivel de estudios',
  trabajo: 'Situación laboral',
  talentos: 'Talentos declarados',
  dones: 'Dones declarados',
  membresia: 'Membresía',
  teologia: 'Estudios teológicos',
  espiritual: 'Área espiritual',
  social: 'Área social',
  servicio: 'Plazo de servicio',
  administrativa: 'Área administrativa',
}
export const sections: { name: string; icon: typeof UsersRound; topics: [Topic, Topic] }[] = [
  { name: 'Población', icon: UsersRound, topics: ['edad', 'genero'] },
  { name: 'Formación y trabajo', icon: GraduationCap, topics: ['formacion', 'trabajo'] },
  { name: 'Dones y talentos', icon: Sparkles, topics: ['talentos', 'dones'] },
  { name: 'Iglesia', icon: Church, topics: ['membresia', 'teologia'] },
  { name: 'Intereses', icon: BookOpen, topics: ['espiritual', 'social'] },
  { name: 'Servicio', icon: HeartHandshake, topics: ['servicio', 'administrativa'] },
]
export const districts = data.districts.filter((d) => d.name !== 'Sin distrito')
export const areas = data.areas.filter((d) => d.name !== 'Sin departamento')
export const offered = data.global.servicio.filter((d) => d.name !== 'No tiene').reduce((s, d) => s + d.n, 0)
export const pct = (n: number, t = data.total) => ((100 * n) / t).toFixed(1).replace('.', ',') + ' %'
export const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll(' ', '-')
export function download() {
  const rows = [['Ámbito', 'Indicador', 'Respuesta', 'Cantidad', 'Total del ámbito', 'Porcentaje']]
  const collect = (area: string, label: string, list: Point[], total: number) => {
    list.forEach(({ name, n }) => rows.push([area, label, name, String(n), String(total), pct(n, total)]))
  }
  function group(area: string, stats: Summary, t: number) {
    for (const k of Object.keys(names) as Topic[]) collect(area, names[k], stats[k], t)
  }
  collect('Nacional', 'Distrito', data.districts, data.total)
  collect('Nacional', 'Departamento', data.areas, data.total)
  group('Nacional', data.global, data.total)
  for (const d of districts) if (d.stats) group('Distrito ' + d.name, d.stats, d.n)
  const csv = rows.map((row) => row.map((s) => '"' + s.replaceAll('"', '""') + '"').join(';')).join('\r\n')
  const el = document.createElement('a')
  el.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
  el.download = 'UJELAB-censo-agregado.csv'
  el.click()
  setTimeout(() => URL.revokeObjectURL(el.href), 1500)
}
