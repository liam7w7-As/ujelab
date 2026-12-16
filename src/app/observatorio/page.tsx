import Portal from "../../Portal";
import { publicMetadata } from "../../seo";

export const metadata = publicMetadata(
  "Observatorio Juvenil | UJELAB",
  "Consulta los resultados públicos del censo de UJELAB por distrito, edad, formación, talentos y predisposición para el servicio.",
  "/observatorio/",
);

export default function Observatorio() {
  return <Portal />;
}
