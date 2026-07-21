import { LucideIcon } from "lucide-react";

type StatsCardProps = {
  icon: LucideIcon;
  value: string;
  title: string;
  subtitle: string;
  bgColor: string;
  iconColor: string;
};

export default function StatsCard({
  icon: Icon,
  value,
  title,
  subtitle,
  bgColor,
  iconColor,
}: StatsCardProps) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm shadow-blue-100/20 transition duration-300 hover:-translate-y-1 hover:shadow-md hover:shadow-blue-100/20">
      <div
        className="mb-4 flex h-10 w-10 items-center justify-center rounded-full"
        style={{ backgroundColor: bgColor }}
      >
        <Icon size={20} color={iconColor} />
      </div>

      <h2 className="text-3xl font-semibold text-[#111827]">{value}</h2>

      <p className="mt-2 text-l font-medium text-[#111827]">{title}</p>

      <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>
    </div>
  );
}
