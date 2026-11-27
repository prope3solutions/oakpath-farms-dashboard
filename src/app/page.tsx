import Link from "next/link";
import { APP_NAME } from "@/lib/app-config";

// Placeholder until sign-in is wired up (step 6 sends people to their screen).
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-4xl text-forest">{APP_NAME}</h1>
      <p className="text-muted-foreground">The app is being built. The approved design is still available.</p>
      <Link className="font-semibold text-forest underline underline-offset-4" href="/mockup.html">
        Open the design mockup
      </Link>
    </main>
  );
}
