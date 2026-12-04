import EventsCorridor from "@/components/home/EventsCorridor";
import Front from "@/components/home/Front";
import ForPromoters from "@/components/home/ForPromoters";
import NightWarp from "@/components/home/NightWarp";
import GroupsSteps from "@/components/home/GroupsSteps";
import HomeFooter from "@/components/home/HomeFooter";
import SideRays from "@/components/effects/SideRays";

export const metadata = {
  title: "SceneMates: find your crew for the night",
  description: "Find your people. Pick your party. Go together.",
  openGraph: {
    title: "SceneMates: find your crew for the night",
    description: "Find your people. Pick your party. Go together.",
  },
};

export default function Home() {
  return (
    <div className="relative w-full min-h-screen">
      {/* Background (fixed, covers screen) */}
      {/*  <div className="fixed inset-0 -z-10">
        <LiquidChrome
          baseColor={[0.2, 0.0, 0.0]}
          speed={0.22}
          amplitude={0.25}
          interactive={false}
        />
      </div> */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        {/* Top Right */}
        <SideRays
          origin="top-right"
          rayColor1="#ffffff"
          rayColor2="#b8c4d6"
          intensity={2.5}
          spread={0.8}
          falloff={1}
          thin={2.2}
          saturation={1.5}
          blend={0.75}
          tilt={-35}
          speed={2.5}
          opacity={0.8}
        />
      </div>
      {/* Foreground Content */}
      <Front />
      <EventsCorridor />
      <ForPromoters />
      <NightWarp />
      <GroupsSteps />
      <HomeFooter />
    </div>
  );
}
