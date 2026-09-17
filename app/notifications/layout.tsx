import AppShell from "@/app/components/layout/AppShell";

export default function NotificationsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell showStatusBanner={false}>{children}</AppShell>;
}
