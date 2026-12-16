// Sección preparada para las fotografías reales que proporcionará UJELAB.
// Importar las fotos desde src/assets/actividades y usar assetUrl(foto) como src.
// Así el mismo contenido funciona en la web y en la vista HTML sin conexión.
export type Activity = {
  id: string
  title: string
  description: string
  src: string | null
  alt: string
}

export const activities: Activity[] = [
  {
    id: 'encuentros',
    title: 'Encuentros que nos acercan',
    description: 'Compartir la fe, aprender juntos y conocer a jóvenes de otros distritos.',
    src: null,
    alt: '',
  },
  {
    id: 'comunidad',
    title: 'La fe se vive en comunidad',
    description: 'Nuestras sociedades de jóvenes son parte de una misma familia en Cristo.',
    src: null,
    alt: '',
  },
  {
    id: 'servicio',
    title: 'Dones puestos al servicio',
    description: 'Con lo que somos y sabemos hacer, podemos servir a Dios y al prójimo.',
    src: null,
    alt: '',
  },
]
