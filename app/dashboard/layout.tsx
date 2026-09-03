import Sidebar from "@/app/components/sidebar/Sidebar";
import Topbar from "@/app/components/navbar/Topbar";
import AppStatusBanner from "@/app/components/AppStatusBanner";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="app-shell flex h-screen overflow-hidden">
      <Sidebar />

      <div className="ml-64 flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar />

        <main className="w-full flex-1 overflow-y-auto p-6">
          <AppStatusBanner />
          {children}
        </main>
      </div>
    </div>
  );
}
