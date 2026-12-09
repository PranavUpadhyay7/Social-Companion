import ClubbersExperience from "@/components/clubbers/ClubbersExperience";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export const metadata = { title: "Clubbers | SceneMates" };

const LAYOUTS = ["stage", "wall", "command", "lineup"];
const PAGES = ["chats", "vibes"];

export default async function ClubbersPage({ searchParams }) {
  const user = await getSessionUser();
  if (!user) redirect("/auth?callbackUrl=/clubbers");

  const params = await searchParams;
  const layout = LAYOUTS.includes(params?.view) ? params.view : "stage";
  const eventId = Number(params?.event) || null;
  // Chats and Vibes have their own addresses: /clubbers?tab=chats (&chat=<id> for one conversation) and ?tab=vibes.
  const tab = PAGES.includes(params?.tab) ? params.tab : null;
  const chatId = tab === "chats" && typeof params?.chat === "string" ? params.chat : null;

  return <ClubbersExperience initialLayout={layout} initialEventId={eventId} initialView={tab || "discover"} initialChatId={chatId} />;
}
