"use client";

import { Plus } from "lucide-react";

type NewProjectCardProps = {
  onClick?: () => void;
};

export default function NewProjectCard({ onClick }: NewProjectCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="
        group
        flex h-full min-h-[340px] w-full
        flex-col items-center justify-center
        rounded-3xl
        border-2 border-dashed border-gray-300
        bg-[#FAFBFC]
        transition-all duration-300
        hover:-translate-y-1
        hover:border-blue-500
        hover:bg-blue-50
        hover:shadow-lg
      "
    >
      <div
        className="
          flex h-16 w-16 items-center justify-center
          rounded-full bg-blue-100
          transition-all duration-300
          group-hover:bg-blue-600
        "
      >
        <Plus
          size={30}
          className="text-blue-600 group-hover:text-white"
        />
      </div>

      <h3 className="mt-6 text-xl font-semibold text-gray-900">
        New Project
      </h3>

      <p className="mt-2 text-sm text-gray-500">
        Create a new project
      </p>
    </button>
  );
}