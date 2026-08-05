"use client";

type ParticipantCardProps = {
  name: string;
  color: string;
};

export default function ParticipantCard({
  name,
  color,
}: ParticipantCardProps) {
  return (
    <div className="relative flex aspect-video items-center justify-center rounded-3xl bg-[#1F2937]">

      <div
        className={`flex h-24 w-24 items-center justify-center rounded-full text-3xl font-bold text-white ${color}`}
      >
        {name}
      </div>

      <div className="absolute bottom-4 left-4 rounded-lg bg-black/50 px-3 py-1 text-white">
        {name}
      </div>

    </div>
  );
}