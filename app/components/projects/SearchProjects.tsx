import { Search } from "lucide-react";

export default function SearchProjects() {
  return (
    <div className="relative w-[460px]">
      <Search
        size={20}
        className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400"
      />

      <input
        type="text"
        placeholder="Search projects..."
        className="h-14 w-full rounded-2xl border border-gray-200 bg-white pl-14 pr-5 text-[16px] outline-none transition focus:border-blue-500"
      />
    </div>
  );
}