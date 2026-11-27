import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { requireFarm } from "@/lib/farm";

export const metadata: Metadata = { title: "Overview" };

// Placeholder: the real overview is built in step 8.
export default async function OverviewPage() {
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  return (
    <main className="p-4 sm:p-8">
      <PageHeader title="Farm overview" subtitle={farm.name} />
    </main>
  );
}
