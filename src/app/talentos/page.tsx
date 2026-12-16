import Directory from "../../talentos/Directory";
import { publicMetadata } from "../../seo";
export const metadata = publicMetadata(
  "Red de talentos y profesionales | UJELAB",
  "Conoce habilidades, profesiones y oficios de la comunidad UJELAB y coordina colaboraciones con sus responsables.",
  "/talentos/",
);
export default function Page() {
  return <Directory />;
}
