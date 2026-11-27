import { farmThemeStyle, requireFarm } from "@/lib/farm";

// Every signed-in screen: re-colour the app with the farm's own colours.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { farm } = await requireFarm();
  return (
    <div className="farm-theme flex flex-1 flex-col bg-background" style={farmThemeStyle(farm)}>
      {children}
    </div>
  );
}
