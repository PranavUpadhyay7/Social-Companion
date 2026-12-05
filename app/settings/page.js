import { redirect } from "next/navigation";
import SettingsForm from "@/components/settings/EditProfile";
import Footer from "@/components/ui/footer-section";
import { getSessionUser } from "@/lib/session";

export const metadata = { title: "Settings | SceneMates" };

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/auth?callbackUrl=%2Fsettings");

  return (
    <main className="min-h-[calc(100dvh-5rem)] text-ink">
      <SettingsForm />
      <Footer />
    </main>
  );
}
