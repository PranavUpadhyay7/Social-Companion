import ClubbersExperience from "@/components/clubbers/ClubbersExperience";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export const metadata = { title: "Clubbers | SceneMates" };

const LAYOUTS = ["stage", "wall", "command", "lineup"];

export default async function ClubbersPage({ searchParams }) {
  const user = await getSessionUser();
  if (!user) redirect("/auth?callbackUrl=/clubbers");

  const params = await searchParams;
  const layout = LAYOUTS.includes(params?.view) ? params.view : "stage";
  const eventId = Number(params?.event) || null;

  return <ClubbersExperience initialLayout={layout} initialEventId={eventId} />;
}
