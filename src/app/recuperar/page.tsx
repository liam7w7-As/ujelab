import { AuthPage } from "../../auth/AuthPages";
export const metadata = {
  title: "Recuperar acceso | UJELAB",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <AuthPage mode="recuperar" />;
}
