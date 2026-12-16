import Requests from "../../../talentos/Requests";
export const metadata = {
  title: "Mis solicitudes de colaboración | UJELAB",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <Requests />;
}
