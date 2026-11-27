import type { Metadata } from "next";
import { Card, Screen } from "@/components/manage/ui";
import { PageHeader } from "@/components/page-header";
import { requireFarm } from "@/lib/farm";
import { TIMEZONES } from "@/lib/validation";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Farm settings" };

export default async function SettingsPage() {
  const { farm } = await requireFarm({ roles: ["owner"] });
  const tz = (TIMEZONES as readonly string[]).includes(farm.timezone) ? (farm.timezone as (typeof TIMEZONES)[number]) : "Africa/Lagos";
  return (
    <Screen>
      <PageHeader title="Farm settings" subtitle="Your farm's name, logo and colours. Everyone in the farm sees them." />
      <Card>
        <SettingsForm
          initial={{
            name: farm.name,
            logoUrl: farm.logoUrl ?? "",
            colorPrimary: farm.colorPrimary ?? "",
            colorAccent: farm.colorAccent ?? "",
            timezone: tz,
          }}
        />
      </Card>
    </Screen>
  );
}
