import { DemoChurchDirectory } from "../../../iglesias/Directory";
export const metadata = {
  title: "Demostración de iglesias | UJELAB",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <DemoChurchDirectory />;
}
