import {
  UsersRound,
  Church,
  GraduationCap,
  BriefcaseBusiness,
  Sparkles,
  HeartHandshake,
  MapPinned,
} from 'lucide-react'

export const fields = [
  { key: 'edad', label: 'Rango de edad', group: 1 },
  { key: 'genero', label: 'Género', group: 1 },
  { key: 'distrito', label: 'Distrito', group: 0 },
  { key: 'departamento', label: 'Departamento', group: 0 },
  { key: 'tipo-iglesia', label: 'Tipo de iglesia', group: 0 },
  { key: 'tipo-sociedad', label: 'Tipo de sociedad', group: 0 },
  { key: 'iglesia', label: 'Nombre de iglesia y sociedad', group: 0 },
  { key: 'membresia', label: 'Membresía', group: 1 },
  { key: 'asistencia', label: 'Con quién asiste', group: 1 },
  { key: 'teologia', label: 'Estudios teológicos', group: 1 },
  { key: 'responsabilidad', label: 'Desempeño congregacional', group: 1 },
  { key: 'situacion-laboral', label: 'Situación laboral', group: 3 },
  { key: 'ocupacion', label: 'Ocupación o desempeño laboral', group: 3 },
  { key: 'estudios', label: 'Nivel académico', group: 2 },
  { key: 'carrera', label: 'Carrera o especialización', group: 2 },
  { key: 'dones', label: 'Dones', group: 4 },
  { key: 'talentos', label: 'Talentos', group: 4 },
  { key: 'descripcion-talentos', label: 'Descripción de talentos', group: 4 },
  { key: 'area-administrativa', label: 'Área administrativa', group: 5 },
  { key: 'area-espiritual', label: 'Área espiritual', group: 5 },
  { key: 'area-social', label: 'Área social', group: 5 },
  { key: 'predisposicion', label: 'Plazo de servicio', group: 5 },
] as const

export const filterGroups = [
  'Territorio y organización',
  'Perfil y vida congregacional',
  'Formación académica',
  'Situación laboral',
  'Dones y talentos',
  'Intereses y servicio',
]

export const themes = [
  { key: 'poblacion', label: 'Población', icon: UsersRound, fields: [0, 1] },
  { key: 'iglesia', label: 'Vida en la iglesia', icon: Church, fields: [4, 5, 6, 7, 8, 9, 10] },
  { key: 'formacion', label: 'Formación', icon: GraduationCap, fields: [13, 14] },
  { key: 'trabajo', label: 'Trabajo', icon: BriefcaseBusiness, fields: [11, 12] },
  { key: 'talentos', label: 'Dones y talentos', icon: Sparkles, fields: [15, 16, 17] },
  { key: 'servicio', label: 'Servicio', icon: HeartHandshake, fields: [21, 18, 19, 20] },
  { key: 'territorio', label: 'Territorio', icon: MapPinned, fields: [3, 2] },
] as const
export type View = 'graficos' | 'tabla' | 'comparar'
