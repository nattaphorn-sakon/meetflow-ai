import AppShell from "@/app/components/layout/AppShell";

export default function ProjectsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell showStatusBanner={false}>{children}</AppShell>;
}
