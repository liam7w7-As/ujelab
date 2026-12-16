import { assetUrl } from "../navigation";
import foto01 from "../assets/actividades/actividad-01.webp";
import miniatura01 from "../assets/actividades/actividad-01-thumb.webp";
import foto02 from "../assets/actividades/actividad-02.webp";
import miniatura02 from "../assets/actividades/actividad-02-thumb.webp";
import foto03 from "../assets/actividades/actividad-03.webp";
import miniatura03 from "../assets/actividades/actividad-03-thumb.webp";
import foto04 from "../assets/actividades/actividad-04.webp";
import miniatura04 from "../assets/actividades/actividad-04-thumb.webp";
import foto05 from "../assets/actividades/actividad-05.webp";
import miniatura05 from "../assets/actividades/actividad-05-thumb.webp";
import foto06 from "../assets/actividades/actividad-06.webp";
import miniatura06 from "../assets/actividades/actividad-06-thumb.webp";
import foto07 from "../assets/actividades/actividad-07.webp";
import miniatura07 from "../assets/actividades/actividad-07-thumb.webp";
import foto08 from "../assets/actividades/actividad-08.webp";
import miniatura08 from "../assets/actividades/actividad-08-thumb.webp";
import foto09 from "../assets/actividades/actividad-09.webp";
import miniatura09 from "../assets/actividades/actividad-09-thumb.webp";
import foto10 from "../assets/actividades/actividad-10.webp";
import miniatura10 from "../assets/actividades/actividad-10-thumb.webp";
import foto11 from "../assets/actividades/actividad-11.webp";
import miniatura11 from "../assets/actividades/actividad-11-thumb.webp";
import foto12 from "../assets/actividades/actividad-12.webp";
import miniatura12 from "../assets/actividades/actividad-12-thumb.webp";
import foto13 from "../assets/actividades/actividad-13.webp";
import miniatura13 from "../assets/actividades/actividad-13-thumb.webp";
import foto14 from "../assets/actividades/actividad-14.webp";
import miniatura14 from "../assets/actividades/actividad-14-thumb.webp";
import foto15 from "../assets/actividades/actividad-15.webp";
import miniatura15 from "../assets/actividades/actividad-15-thumb.webp";
import foto16 from "../assets/actividades/actividad-16.webp";
import miniatura16 from "../assets/actividades/actividad-16-thumb.webp";
import foto17 from "../assets/actividades/actividad-17.webp";
import miniatura17 from "../assets/actividades/actividad-17-thumb.webp";
import foto18 from "../assets/actividades/actividad-18.webp";
import miniatura18 from "../assets/actividades/actividad-18-thumb.webp";
import foto19 from "../assets/actividades/actividad-19.webp";
import miniatura19 from "../assets/actividades/actividad-19-thumb.webp";
import foto20 from "../assets/actividades/actividad-20.webp";
import miniatura20 from "../assets/actividades/actividad-20-thumb.webp";
import foto21 from "../assets/actividades/actividad-21.webp";
import miniatura21 from "../assets/actividades/actividad-21-thumb.webp";

export type Activity = {
  id: string;
  title: string;
  description: string;
  src: string;
  thumbnail: string;
  alt: string;
  width: number;
  height: number;
};

// Fotografías proporcionadas por UJELAB. La galería es nacional, sin atribuir distritos ni fechas.
export const activities: Activity[] = [
  {
    id: "actividad-13",
    title: "Encuentros que nos acercan",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto13),
    thumbnail: assetUrl(miniatura13),
    alt: "Un encuentro de jóvenes llena el salón de una iglesia.",
    width: 1600,
    height: 900,
  },
  {
    id: "actividad-14",
    title: "La fe también se comparte afuera",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto14),
    thumbnail: assetUrl(miniatura14),
    alt: "Un grupo de jóvenes posa al aire libre junto a un muro de piedra.",
    width: 1600,
    height: 986,
  },
  {
    id: "actividad-16",
    title: "Una familia que sigue creciendo",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto16),
    thumbnail: assetUrl(miniatura16),
    alt: "Fotografía grupal de jóvenes en el patio de un edificio.",
    width: 1600,
    height: 716,
  },
  {
    id: "actividad-12",
    title: "La iglesia, nuestra casa",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto12),
    thumbnail: assetUrl(miniatura12),
    alt: "Una comunidad de UJELAB reunida frente a una iglesia bajo el cielo azul.",
    width: 1280,
    height: 960,
  },
  {
    id: "actividad-21",
    title: "Juntos en nuestra casa",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto21),
    thumbnail: assetUrl(miniatura21),
    alt: "Fotografía de una comunidad de UJELAB frente a una iglesia.",
    width: 1280,
    height: 960,
  },
  {
    id: "actividad-09",
    title: "Muchos lugares, un mismo corazón",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto09),
    thumbnail: assetUrl(miniatura09),
    alt: "Participantes reunidos con distintos estandartes de UJELAB.",
    width: 1600,
    height: 1066,
  },
  {
    id: "actividad-20",
    title: "Recuerdos que nos acompañan",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto20),
    thumbnail: assetUrl(miniatura20),
    alt: "Jóvenes comparten un encuentro en un paisaje cubierto de nieve.",
    width: 970,
    height: 628,
  },
  {
    id: "actividad-18",
    title: "Compartir con gratitud",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto18),
    thumbnail: assetUrl(miniatura18),
    alt: "Una comunidad sostiene letras de agradecimiento al aire libre.",
    width: 1599,
    height: 791,
  },
  {
    id: "actividad-15",
    title: "Dones puestos al servicio",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto15),
    thumbnail: assetUrl(miniatura15),
    alt: "Jóvenes participan de una actividad frente a un escenario.",
    width: 1280,
    height: 960,
  },
  {
    id: "actividad-04",
    title: "Una juventud, una familia",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto04),
    thumbnail: assetUrl(miniatura04),
    alt: "Grupo de jóvenes sostiene letras durante un encuentro en una iglesia.",
    width: 1600,
    height: 1066,
  },
  {
    id: "actividad-01",
    title: "Una fe que nos reúne",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto01),
    thumbnail: assetUrl(miniatura01),
    alt: "Jóvenes reunidos junto a estandartes de UJELAB en un salón de iglesia.",
    width: 1600,
    height: 1066,
  },
  {
    id: "actividad-02",
    title: "Juntos, de distintos lugares",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto02),
    thumbnail: assetUrl(miniatura02),
    alt: "Grupo de jóvenes con camisas guindas junto a estandartes de UJELAB.",
    width: 1600,
    height: 1066,
  },
  {
    id: "actividad-03",
    title: "Encontrarnos en la fe",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto03),
    thumbnail: assetUrl(miniatura03),
    alt: "Participantes de un encuentro sostienen un estandarte frente al púlpito.",
    width: 1600,
    height: 1066,
  },
  {
    id: "actividad-05",
    title: "Compartimos el mismo camino",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto05),
    thumbnail: assetUrl(miniatura05),
    alt: "Participantes de UJELAB reunidos con banderas y estandartes.",
    width: 1600,
    height: 1066,
  },
  {
    id: "actividad-06",
    title: "Nuestra identidad nos une",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto06),
    thumbnail: assetUrl(miniatura06),
    alt: "Jóvenes ingresan con un estandarte por el pasillo de una iglesia.",
    width: 1066,
    height: 1600,
  },
  {
    id: "actividad-07",
    title: "Unidos para servir",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto07),
    thumbnail: assetUrl(miniatura07),
    alt: "Grupo de participantes junto a un estandarte azul de UJELAB.",
    width: 1600,
    height: 1066,
  },
  {
    id: "actividad-08",
    title: "Una generación que participa",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto08),
    thumbnail: assetUrl(miniatura08),
    alt: "Jóvenes posan con un estandarte frente al escenario de una iglesia.",
    width: 1600,
    height: 1066,
  },
  {
    id: "actividad-10",
    title: "La alegría de encontrarnos",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto10),
    thumbnail: assetUrl(miniatura10),
    alt: "Jóvenes comparten un encuentro junto a estandartes institucionales.",
    width: 1600,
    height: 1066,
  },
  {
    id: "actividad-11",
    title: "Caminamos en comunidad",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto11),
    thumbnail: assetUrl(miniatura11),
    alt: "Participantes llevan un estandarte por el pasillo de una iglesia.",
    width: 1066,
    height: 1600,
  },
  {
    id: "actividad-17",
    title: "La juventud se hace presente",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto17),
    thumbnail: assetUrl(miniatura17),
    alt: "Jóvenes presentan una actividad dentro de una iglesia.",
    width: 1280,
    height: 963,
  },
  {
    id: "actividad-19",
    title: "Un mismo propósito",
    description: "Momentos compartidos por la juventud de UJELAB en Bolivia.",
    src: assetUrl(foto19),
    thumbnail: assetUrl(miniatura19),
    alt: "Un grupo de jóvenes reunido frente a una construcción.",
    width: 1040,
    height: 488,
  },
];
