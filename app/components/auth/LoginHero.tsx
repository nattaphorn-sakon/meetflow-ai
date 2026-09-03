import Image from "next/image";

export default function LoginHero() {
  return (
    <section className="flex min-h-screen flex-col justify-between bg-gradient-to-br from-[#312EED] via-[#2563EB] to-[#60A5FA] px-16 py-12">
      <div className="-ml-2 mt-10 flex items-center">
        <Image
          src="/images/logo.png"
          alt="MeetFlow AI"
          width={70}
          height={70}
          className="block"
          priority
        />

        <h1 className=" text-[35px] font-bold leading-none text-white m-0">
          MeetFlow AI
        </h1>
      </div>
      <div className="mt-5 space-y-8">
  <h2 className="text-[64px] font-bold leading-[72px] text-white">
    Run smarter
    <br />
    meetings with AI
  </h2>

  <p className="max-w-[520px] text-[22px] leading-[36px] text-blue-100">
    Auto-transcribe, summarize, and generate action
    items from every meeting so your team can focus
    on what matters.
  </p>

  <div className="ml-5.5 flex gap-5 pt-2">
  <button type="button" className="rounded-full border border-white/30 bg-white/10 px-8 py-4 text-lg font-medium text-white backdrop-blur-md transition hover:bg-white/20">
    Auto-summary
  </button>

  <button type="button" className="ml-12 rounded-full border border-white/30 bg-white/10 px-8 py-4 text-lg font-medium text-white backdrop-blur-md transition hover:bg-white/20">
    Task generation
  </button>

  <button type="button" className="ml-12 rounded-full border border-white/30 bg-white/10 px-8 py-4 text-lg font-medium text-white backdrop-blur-md transition hover:bg-white/20">
    Live transcript
  </button>
</div>
<div className="grid grid-cols-3 gap-6">

  <div className="rounded-[24px] bg-white/10 p-8 backdrop-blur-md text-center">
    <h2 className="text-5xl font-bold text-white">
      12K+
    </h2>

    <p className="mt-2 text-xl text-blue-100">
      Teams
    </p>
  </div>

  <div className="rounded-[24px] bg-white/10 p-8 backdrop-blur-md text-center">
    <h2 className="text-5xl font-bold text-white">
      2M+
    </h2>

    <p className="mt-2 text-xl text-blue-100">
      Meetings
    </p>
  </div>

  <div className="rounded-[24px] bg-white/10 p-8 backdrop-blur-md text-center">
    <h2 className="text-5xl font-bold text-white">
      98%
    </h2>

    <p className="mt-2 text-xl text-blue-100">
      Satisfaction
    </p>
  </div>

</div>
</div>

    </section>
  );
}