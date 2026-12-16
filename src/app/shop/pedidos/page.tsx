import Orders from "../../../shop/Orders";
export const metadata = {
  title: "Mis pedidos | UJELAB Shop",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <Orders />;
}
