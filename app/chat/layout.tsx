import AppShell from "@/app/components/layout/AppShell";

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppShell
      showStatusBanner={false}
      mainClassName="flex w-full min-w-0 flex-1 flex-col overflow-hidden p-0"
    >
      {children}
    </AppShell>
  );
}
