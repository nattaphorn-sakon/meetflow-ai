import Sidebar from "@/app/components/sidebar/Sidebar";
import Topbar from "@/app/components/navbar/Topbar";

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="app-shell flex h-screen overflow-hidden">
      <Sidebar />

      <div className="ml-64 flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar />

        <main className="flex min-h-0 w-full flex-1 flex-col overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
