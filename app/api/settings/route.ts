import { NextResponse } from "next/server";

import {
  readSettingsPayload,
  validateSettings,
} from "@/app/lib/settings";

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const settings = readSettingsPayload(body);
  if (!settings) {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const error = validateSettings(settings);
  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }

  return NextResponse.json({ settings });
}
