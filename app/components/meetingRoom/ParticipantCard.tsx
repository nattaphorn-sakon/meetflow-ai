"use client";

type ParticipantCardProps = {
  name: string;
  color: string;
  isSpeaking?: boolean;
};

export default function ParticipantCard({
  name,
  color,
  isSpeaking = false,
}: ParticipantCardProps) {
  return (
    <div
      className={`relative flex h-full w-full items-center justify-center rounded-xl bg-[#1a233d] border ${
        isSpeaking ? "border-blue-500 ring-1 ring-blue-500" : "border-slate-800"
      }`}
    >
      {/* Speaking Badge */}
      {isSpeaking && (
        <span className="absolute top-3 right-3 bg-blue-600 text-white text-[10px] font-medium px-2 py-0.5 rounded-full">
          Speaking
        </span>
      )}

      {/* Avatar Circle */}
      <div
        className={`flex h-16 w-16 items-center justify-center rounded-full text-xl font-bold text-white ${color}`}
      >
        {name}
      </div>

      {/* Name Label */}
      <div className="absolute bottom-3 left-3 text-xs font-medium text-slate-300">
        {name}
      </div>
    </div>
  );
}
