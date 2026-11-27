import type { Metadata } from "next";
import { requireFarm } from "@/lib/farm";

export const metadata: Metadata = { title: "Home" };

// Placeholder: the worker home is built in step 7.
export default async function WorkerHome() {
  const { fullName } = await requireFarm();
  return <h1 className="text-3xl text-forest">Hello, {fullName.split(" ")[0]}</h1>;
}
