import { ModuleScreen } from "./module-screen";
import { getModuleConfig } from "@/lib/nightops/data/module-config";

export async function ModulePage({ params, moduleKey }: { params: Promise<{ venueSlug: string }>; moduleKey: string }) {
  const { venueSlug } = await params;
  return <ModuleScreen config={getModuleConfig(moduleKey)} venueSlug={venueSlug} />;
}
