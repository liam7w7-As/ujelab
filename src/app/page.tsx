import Landing from "../Landing";
import { publicMetadata, siteTitle, siteDescription } from "../seo";
export const metadata = publicMetadata(siteTitle, siteDescription, "/");

export default function Home() {
  return <Landing />;
}
