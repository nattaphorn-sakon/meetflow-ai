export type MentionMember = {
  userId?: number | null;
  name: string;
};

export type CommentPart =
  | { kind: "text"; value: string }
  | { kind: "mention"; userId: number; name: string };

const TOKEN = /@\[([^\]]*)\]\(user:(\d+)\)/g;

export function encodeMention(name: string, userId: number): string {
  const safe = name.replace(/[[\]]/g, "").trim() || "User";
  return `@[${safe}](user:${userId})`;
}

export function mentionedUserIds(body: string): number[] {
  const ids: number[] = [];
  const seen = new Set<number>();
  const re = new RegExp(TOKEN.source, "g");
  let match: RegExpExecArray | null;
  while ((match = re.exec(body))) {
    const id = Number(match[2]);
    if (!Number.isInteger(id) || id <= 0 || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
  return ids;
}

export function mentionsToPlainText(body: string): string {
  return body.replace(/@\[([^\]]*)\]\(user:\d+\)/g, "@$1");
}

export function activeMention(
  text: string,
  cursor: number
): { start: number; query: string } | null {
  const before = text.slice(0, Math.max(0, cursor));
  const match = before.match(/(^|[\s])@([^\s@]*)$/);
  if (!match) return null;
  return {
    start: before.lastIndexOf("@"),
    query: match[2] ?? "",
  };
}

export function encodeMentionsInText(
  text: string,
  members: MentionMember[]
): string {
  const sorted = members
    .map((member) => ({
      userId: Number(member.userId),
      name: member.name.trim(),
    }))
    .filter((member) => member.userId > 0 && member.name)
    .sort((a, b) => b.name.length - a.name.length);

  let result = "";
  let index = 0;
  while (index < text.length) {
    if (text.startsWith("@[", index)) {
      const end = text.indexOf(")", index);
      if (end !== -1) {
        result += text.slice(index, end + 1);
        index = end + 1;
        continue;
      }
    }
    if (text[index] === "@") {
      const rest = text.slice(index + 1);
      const member = sorted.find((item) => {
        if (!rest.startsWith(item.name)) return false;
        const next = rest[item.name.length];
        return !next || /[\s.,!?;:]/.test(next);
      });
      if (member) {
        result += encodeMention(member.name, member.userId);
        index += 1 + member.name.length;
        continue;
      }
    }
    result += text[index];
    index += 1;
  }
  return result;
}

export function parseCommentBody(
  body: string,
  members: MentionMember[] = []
): CommentPart[] {
  const parts: CommentPart[] = [];
  const re = new RegExp(TOKEN.source, "g");
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(body))) {
    if (match.index > last) {
      parts.push(...splitPlainMentions(body.slice(last, match.index), members));
    }
    const userId = Number(match[2]);
    if (Number.isInteger(userId) && userId > 0) {
      parts.push({ kind: "mention", name: match[1], userId });
    } else {
      parts.push({ kind: "text", value: match[0] });
    }
    last = match.index + match[0].length;
  }
  if (last < body.length) {
    parts.push(...splitPlainMentions(body.slice(last), members));
  }
  return parts.length ? parts : [{ kind: "text", value: body }];
}

function splitPlainMentions(text: string, members: MentionMember[]): CommentPart[] {
  if (!text) return [];
  const sorted = members
    .map((member) => ({
      userId: Number(member.userId),
      name: member.name.trim(),
    }))
    .filter((member) => member.userId > 0 && member.name)
    .sort((a, b) => b.name.length - a.name.length);
  if (sorted.length === 0) return [{ kind: "text", value: text }];

  const parts: CommentPart[] = [];
  let index = 0;
  while (index < text.length) {
    if (text[index] === "@") {
      const rest = text.slice(index + 1);
      const member = sorted.find((item) => {
        if (!rest.startsWith(item.name)) return false;
        const next = rest[item.name.length];
        return !next || /[\s.,!?;:]/.test(next);
      });
      if (member) {
        parts.push({
          kind: "mention",
          userId: member.userId,
          name: member.name,
        });
        index += 1 + member.name.length;
        continue;
      }
    }
    const nextAt = text.indexOf("@", index + 1);
    const end = nextAt === -1 ? text.length : nextAt;
    parts.push({ kind: "text", value: text.slice(index, end) });
    index = end;
  }
  return parts;
}
