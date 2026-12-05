import type { Metadata } from "next";
import { requireFarm } from "@/lib/farm";
import { HealthKindPage } from "../_health/kind-page";

export const metadata: Metadata = { title: "Medicine" };

export default async function MedicinePage() {
  await requireFarm({ roles: ["owner", "manager"] });
  return <HealthKindPage kind="medicine" />;
}
