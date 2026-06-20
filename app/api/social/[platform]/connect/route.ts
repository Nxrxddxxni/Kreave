import { NextResponse, type NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { getProvider } from "@/lib/social";
import { PLATFORMS } from "@/data/platforms";
import type { Platform } from "@/types";

const VALID = new Set(PLATFORMS.map((p) => p.value));
const STATE_COOKIE = "social_oauth_state";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ platform: string }> },
) {
  const { platform } = await params;
  const origin = request.nextUrl.origin;

  if (!VALID.has(platform as Platform)) {
    return NextResponse.redirect(`${origin}/creator/accounts?error=unsupported`);
  }

  const provider = getProvider(platform as Platform);
  if (!provider || !provider.isConfigured()) {
    return NextResponse.redirect(
      `${origin}/creator/accounts?error=unavailable`,
    );
  }

  // Must be a signed-in creator.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(`${origin}/login`);
  }

  const state = randomBytes(16).toString("hex");
  const response = NextResponse.redirect(provider.getAuthUrl(state));
  response.cookies.set(STATE_COOKIE, `${platform}:${state}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600, // 10 minutes
  });
  return response;
}
