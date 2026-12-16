import { AuthPage } from "../../auth/AuthPages";
export const metadata = {
  title: "Crear cuenta | UJELAB",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <AuthPage mode="registro" />;
}
