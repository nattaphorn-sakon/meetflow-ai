"use client";

import ProfileLink from "@/app/components/ui/ProfileLink";
import { parseCommentBody, type MentionMember } from "@/lib/comment-mentions";

type CommentBodyProps = {
  text: string;
  members?: MentionMember[];
};

export default function CommentBody({ text, members = [] }: CommentBodyProps) {
  const parts = parseCommentBody(text, members);
  return (
    <p className="whitespace-pre-wrap text-sm font-medium leading-relaxed text-slate-800">
      {parts.map((part, index) =>
        part.kind === "text" ? (
          <span key={`t-${index}`}>{part.value}</span>
        ) : (
          <ProfileLink
            key={`m-${part.userId}-${index}`}
            userId={part.userId}
            className="font-medium text-slate-800 hover:underline"
          >
            @{part.name}
          </ProfileLink>
        )
      )}
    </p>
  );
}
