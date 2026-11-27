import { redirect } from "next/navigation";
import { homeFor, requireFarm } from "@/lib/farm";

// Sends each person to their own screen: owners and managers to the
// overview, workers to the worker home. No farm yet: to setup.
export default async function Root() {
  const { role } = await requireFarm();
  redirect(homeFor(role));
}
