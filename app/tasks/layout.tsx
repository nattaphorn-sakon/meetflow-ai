import AppShell from "@/app/components/layout/AppShell";

export default function TasksLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell showStatusBanner={false}>{children}</AppShell>;
}
