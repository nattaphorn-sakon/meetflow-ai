"use client";

import { useState } from "react";
import { Check, Users } from "lucide-react";

const members = [
  {
    name: "Mike Chen",
    email: "mike@acme.com",
    initials: "MC",
    color: "bg-purple-500",
  },
  {
    name: "Emma Wilson",
    email: "emma@acme.com",
    initials: "EW",
    color: "bg-green-500",
  },
  {
    name: "James Lee",
    email: "james@acme.com",
    initials: "JL",
    color: "bg-orange-500",
  },
  {
    name: "Priya Patel",
    email: "priya@acme.com",
    initials: "PP",
    color: "bg-pink-500",
  },
];

export default function ParticipantsCard() {
  const [selected, setSelected] = useState([
    "Mike Chen",
    "Emma Wilson",
  ]);

  function toggle(name: string) {
    if (selected.includes(name)) {
      setSelected(
        selected.filter((item) => item !== name)
      );
    } else {
      setSelected([...selected, name]);
    }
  }

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">

      <div className="mb-6 flex items-center gap-2">
        <Users size={20} />
        <h2 className="text-2xl font-semibold">
          Participants
        </h2>
      </div>

      <div className="space-y-4">

        {members.map((member) => {
          const active = selected.includes(member.name);

          return (
            <button
              key={member.name}
              onClick={() => toggle(member.name)}
              className={`flex w-full items-center justify-between rounded-2xl border p-4 transition ${
                active
                  ? "border-blue-600 bg-blue-50"
                  : "border-gray-200 hover:border-blue-300"
              }`}
            >
              <div className="flex items-center gap-4">

                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-full text-sm font-semibold text-white ${member.color}`}
                >
                  {member.initials}
                </div>

                <div className="text-left">
                  <h3 className="font-semibold">
                    {member.name}
                  </h3>

                  <p className="text-sm text-gray-500">
                    {member.email}
                  </p>
                </div>

              </div>

              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                  active
                    ? "border-blue-600 bg-blue-600"
                    : "border-gray-300"
                }`}
              >
                {active && (
                  <Check
                    size={15}
                    className="text-white"
                  />
                )}
              </div>
            </button>
          );
        })}

      </div>

    </div>
  );
}