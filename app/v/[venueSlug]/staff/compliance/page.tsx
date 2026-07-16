import { ModulePage } from "@/components/nightops/module-page";

export default function Page({ params }: { params: Promise<{ venueSlug: string }> }) {
  return <ModulePage params={params} moduleKey="documents-compliance" />;
}