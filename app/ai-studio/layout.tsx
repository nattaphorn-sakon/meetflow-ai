import AppShell from "@/app/components/layout/AppShell";

export default function AIStudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppShell
      showStatusBanner={false}
      mainClassName="w-full min-w-0 flex-1 overflow-x-hidden overflow-y-auto"
    >
      {children}
    </AppShell>
  );
}