import { createClient } from "@/lib/supabase/server";
import type { Profile, Role } from "@/types";

export interface SessionProfile {
  userId: string;
  email: string | null;
  profile: Profile | null;
}

// Resolves the authenticated user and their profile (server-side).
export async function getSessionProfile(): Promise<SessionProfile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  return { userId: user.id, email: user.email ?? null, profile };
}

export function dashboardHome(role: Role | undefined | null): string {
  return role === "brand" ? "/brand/dashboard" : "/creator/dashboard";
}
