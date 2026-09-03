export type IceServerConfig = {
  urls: string | string[];
  username?: string;
  credential?: string;
};

export function iceServersFromEnv(): IceServerConfig[] {
  const stun = (process.env.STUN_URLS || "stun:stun.l.google.com:19302")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const servers: IceServerConfig[] = stun.map((urls) => ({ urls }));
  const turnUrl = process.env.TURN_URL?.trim();
  if (turnUrl) {
    servers.push({
      urls: turnUrl,
      username: process.env.TURN_USERNAME || undefined,
      credential: process.env.TURN_CREDENTIAL || undefined,
    });
  }
  return servers;
}
