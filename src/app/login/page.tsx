import { AuthPage } from "../../auth/AuthPages";
export const metadata = {
  title: "Iniciar sesión | UJELAB",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <AuthPage mode="login" />;
}
