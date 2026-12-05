import type { Metadata } from "next";
import { requireFarm } from "@/lib/farm";
import { HealthKindPage } from "../_health/kind-page";

export const metadata: Metadata = { title: "Vaccines" };

export default async function VaccinesPage() {
  await requireFarm({ roles: ["owner", "manager"] });
  return <HealthKindPage kind="vaccine" />;
}
