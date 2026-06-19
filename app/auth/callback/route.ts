import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { dashboardHome } from "@/lib/auth";

// Handles OAuth + email-confirmation redirects by exchanging the code for a
// session, then routes the user to their role's dashboard.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const redirectedFrom = searchParams.get("redirectedFrom");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      if (redirectedFrom) {
        return NextResponse.redirect(`${origin}${redirectedFrom}`);
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      let role: "creator" | "brand" | undefined;
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();
        role = profile?.role as "creator" | "brand" | undefined;
      }
      return NextResponse.redirect(`${origin}${dashboardHome(role)}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
