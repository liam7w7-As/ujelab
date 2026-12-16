import { DemoOrders } from "../../../../shop/Orders";
export const metadata = {
  title: "Mis pedidos · Demostración",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <DemoOrders />;
}
