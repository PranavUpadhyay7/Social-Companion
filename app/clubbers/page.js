import ClubbersExperience from "@/components/clubbers/ClubbersExperience";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export const metadata = { title: "Clubbers | SceneMates" };

export default async function ClubbersPage() {
  const user = await getSessionUser();
  if (!user) redirect("/auth?callbackUrl=/clubbers");

  return <ClubbersExperience />;
}
