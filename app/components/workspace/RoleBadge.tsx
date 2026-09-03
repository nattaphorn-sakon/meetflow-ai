type Props = {
  role: string;
};

export default function RoleBadge({ role }: Props) {
  const styles = {
    Owner: "bg-amber-100 text-amber-700",
    Admin: "bg-blue-100 text-blue-700",
    Member: "bg-gray-100 text-gray-700",
  };
  const label = role.toLowerCase() === "owner" ? "Owner" : "Member";

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium ${
        styles[label as keyof typeof styles]
      }`}
    >
      {label}
    </span>
  );
}