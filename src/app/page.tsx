import DashboardOverview from "@/components/dashboard/DashboardOverview";
import AnnouncementBanner from "@/components/announcements/AnnouncementBanner";

export default function Dashboard() {
  return (
    <div className="space-y-4">
      <AnnouncementBanner />
      <DashboardOverview />
    </div>
  );
}