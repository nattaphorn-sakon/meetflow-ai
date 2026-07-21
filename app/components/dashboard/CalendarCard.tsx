export default function CalendarCard() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm shadow-blue-100/20">
      <h2 className="text-xl font-semibold text-[#111827]">
        July 2026
      </h2>

      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-sm">

        {["S","M","T","W","T","F","S"].map((day, i) => (
          <div
            key={`${day}-${i}`}
            className="py-1 text-xs font-semibold text-gray-400"
          >
            {day}
          </div>
        ))}

        {Array.from({length:31}).map((_,i)=>(
          <div
            key={i}
            className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-sm ${
              i===8
                ? "bg-[#3B5BFF] font-semibold text-white"
                :"text-gray-700 hover:bg-gray-100"
            }`}
          >
            {i+1}
          </div>
        ))}

      </div>

      <div className="mt-5 border-t border-[#E5E7EB] pt-4">

        <h3 className="text-l font-medium text-[#111827]">
          Today&apos;s meetings
        </h3>

        <div className="mt-3 space-y-3">

          <div className="border-l-2 border-[#3B5BFF] pl-3">
            <p className="text-sm font-medium text-[#111827]">
              Product Roadmap
            </p>

            <p className="text-xs text-gray-500">
              10:00 AM
            </p>
          </div>

          <div className="border-l-2 border-[#3B5BFF] pl-3">
            <p className="text-sm font-medium text-[#111827]">
              Design Review
            </p>

            <p className="text-xs text-gray-500">
              2:00 PM
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
