import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const AUTH_PATHS = ["/login", "/signup"];
const CREATOR_PREFIX = "/creator";
const BRAND_PREFIX = "/brand";

function isProtected(pathname: string) {
  return (
    pathname.startsWith(CREATOR_PREFIX) || pathname.startsWith(BRAND_PREFIX)
  );
}

// Refreshes the Supabase session and enforces auth + role-aware routing.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // IMPORTANT: do not run code between createServerClient and getUser().
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Unauthenticated user hitting a protected route → login.
  if (!user && isProtected(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirectedFrom", pathname);
    return NextResponse.redirect(url);
  }

  if (user) {
    // Resolve role to drive routing.
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const role = profile?.role as "creator" | "brand" | undefined;
    const home = role === "brand" ? "/brand/dashboard" : "/creator/dashboard";

    // Authenticated user on an auth page → their dashboard.
    if (AUTH_PATHS.includes(pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = home;
      url.search = "";
      return NextResponse.redirect(url);
    }

    // Block cross-role access.
    if (role === "creator" && pathname.startsWith(BRAND_PREFIX)) {
      const url = request.nextUrl.clone();
      url.pathname = "/creator/dashboard";
      return NextResponse.redirect(url);
    }
    if (role === "brand" && pathname.startsWith(CREATOR_PREFIX)) {
      const url = request.nextUrl.clone();
      url.pathname = "/brand/dashboard";
      return NextResponse.redirect(url);
    }
  }

  return response;
}
