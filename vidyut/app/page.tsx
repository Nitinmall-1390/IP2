import Hero from "@/components/sections/Hero";
import LiveDashboard from "@/components/sections/LiveDashboard";
import AttentionHeatmap from "@/components/sections/AttentionHeatmap";
import MoodCoach from "@/components/sections/MoodCoach";
import FocusSession from "@/components/sections/FocusSession";
import AmbientSound from "@/components/sections/AmbientSound";
import ControlPanel from "@/components/sections/ControlPanel";
import AlertHistory from "@/components/sections/AlertHistory";
import DailyReport from "@/components/sections/DailyReport";
import Footer from "@/components/sections/Footer";

export default function Home() {
  return (
    <main>
      <Hero />
      <LiveDashboard />
      <AttentionHeatmap />
      <MoodCoach />
      <FocusSession />
      <AmbientSound />
      <ControlPanel />
      <AlertHistory />
      <DailyReport />
      <Footer />
    </main>
  );
}
