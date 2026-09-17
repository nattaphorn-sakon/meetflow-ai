import AppShell from "@/app/components/layout/AppShell";

export default function ReportsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell showStatusBanner={false}>{children}</AppShell>;
}
