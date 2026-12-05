import { EntryDateProvider } from "@/components/entry-date";
import { farmThemeStyle, isManager, requireFarm } from "@/lib/farm";
import { todayIn } from "@/lib/periods";

// Every signed-in screen: re-colour the app with the farm's own colours.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { farm, role } = await requireFarm();
  return (
    <div className="farm-theme flex flex-1 flex-col bg-background" style={farmThemeStyle(farm)}>
      <EntryDateProvider today={todayIn(farm.timezone)} maxBack={isManager(role) ? 400 : 7}>
        {children}
      </EntryDateProvider>
    </div>
  );
}
