import AppShell from "@/app/components/layout/AppShell";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell showStatusBanner={false}>{children}</AppShell>;
}
