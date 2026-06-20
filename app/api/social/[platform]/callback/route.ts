import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProvider } from "@/lib/social";
import { syncAccount } from "@/lib/social/sync";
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
  const accounts = `${origin}/creator/accounts`;
  const fail = (reason: string) =>
    NextResponse.redirect(`${accounts}?error=${reason}`);

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const oauthError = request.nextUrl.searchParams.get("error");

  if (oauthError) return fail("denied");
  if (!VALID.has(platform as Platform)) return fail("unsupported");
  if (!code || !state) return fail("invalid");

  // CSRF: the state must match the cookie we set on connect.
  const cookie = request.cookies.get(STATE_COOKIE)?.value;
  if (cookie !== `${platform}:${state}`) return fail("state");

  const provider = getProvider(platform as Platform);
  if (!provider) return fail("unsupported");

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.redirect(`${origin}/login`);

    const tokens = await provider.exchangeCode(code);
    await syncAccount({
      db: supabase,
      admin: createAdminClient(),
      creatorId: user.id,
      platform: platform as Platform,
      tokens,
    });

    const response = NextResponse.redirect(`${accounts}?connected=${platform}`);
    response.cookies.set(STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  } catch (e) {
    console.error("social callback error", e);
    if (e instanceof Error && e.message.includes("No YouTube channel")) {
      return fail("no_channel");
    }
    return fail("connect");
  }
}
