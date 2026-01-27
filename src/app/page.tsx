import { getSiteConfig } from "@/lib/siteStore";
import SiteShell from "@/components/SiteShell";

export default async function Home() {
  const config = await getSiteConfig();
  return <SiteShell initialConfig={config} />;
}
