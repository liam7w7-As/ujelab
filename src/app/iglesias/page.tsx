import ChurchDirectory from "../../iglesias/Directory";
import { publicMetadata } from "../../seo";
export const metadata = publicMetadata(
  "Iglesias Los Amigos en Bolivia | UJELAB",
  "Explora el directorio de iglesias por distrito. Consulta las referencias del censo y las ubicaciones verificadas de las comunidades Los Amigos de Bolivia.",
  "/iglesias/",
);
export default function Page() {
  return <ChurchDirectory />;
}
