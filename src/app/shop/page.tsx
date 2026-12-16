import Shop from "../../shop/Shop";
import { publicMetadata } from "../../seo";
export const metadata = publicMetadata(
  "UJELAB Shop",
  "Explora la colección de UJELAB Shop y coordina tus pedidos con nuestro equipo por WhatsApp.",
  "/shop/",
);
export default function Page() {
  return <Shop />;
}
