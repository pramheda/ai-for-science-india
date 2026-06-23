import { getLandscape } from "@/lib/data";
import Explorer from "@/components/Explorer";

// Re-read the JSON on each request so the autonomous updater's changes
// show up without a rebuild.
export const dynamic = "force-dynamic";

export default async function Page() {
  const { orgs, investors, generatedAt } = await getLandscape();
  return (
    <Explorer orgs={orgs} investors={investors} generatedAt={generatedAt} />
  );
}
