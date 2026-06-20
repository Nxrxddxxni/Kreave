import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DisconnectButton } from "@/components/creator/disconnect-button";
import { PLATFORMS } from "@/data/platforms";
import {
  isPlatformConfigured,
  isPlatformImplemented,
} from "@/lib/social";
import { createClient } from "@/lib/supabase/server";
import type { Platform } from "@/types";

const ERROR_MESSAGES: Record<string, string> = {
  denied: "Connection cancelled.",
  unsupported: "That platform isn't supported.",
  unavailable: "That platform isn't available yet.",
  invalid: "The connection request was invalid. Please try again.",
  state: "Security check failed. Please try connecting again.",
  no_channel:
    "That Google account has no YouTube channel. Connect an account that has one.",
  connect: "We couldn't finish connecting. Please try again.",
};

export default async function CreatorAccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  const { connected, error } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: rows } = user
    ? await supabase
        .from("social_accounts")
        .select("platform, username")
        .eq("creator_id", user.id)
    : { data: [] };

  const connectedMap = new Map(
    (rows ?? []).map((r) => [r.platform as Platform, r.username as string | null]),
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Connected accounts
        </h1>
        <p className="text-[var(--color-muted)]">
          Link social platforms to sync your analytics.
        </p>
      </div>

      {connected && (
        <div className="rounded-md border border-[var(--color-primary)] bg-[var(--color-primary)]/10 px-4 py-3 text-sm">
          {connected.charAt(0).toUpperCase() + connected.slice(1)} connected
          successfully.
        </div>
      )}
      {error && (
        <div className="rounded-md border border-[var(--color-secondary)] bg-[var(--color-secondary)]/10 px-4 py-3 text-sm">
          {ERROR_MESSAGES[error] ?? "Something went wrong."}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {PLATFORMS.map((p) => {
          const isConnected = connectedMap.has(p.value);
          const username = connectedMap.get(p.value);
          const configured = isPlatformConfigured(p.value);
          const implemented = isPlatformImplemented(p.value);

          return (
            <Card key={p.value}>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="text-base">{p.label}</CardTitle>
                {isConnected ? (
                  <Badge>Connected</Badge>
                ) : (
                  <Badge variant="outline">Not connected</Badge>
                )}
              </CardHeader>
              <CardContent>
                {isConnected ? (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--color-muted)]">
                      {username ?? "—"}
                    </span>
                    <DisconnectButton platform={p.value} />
                  </div>
                ) : configured ? (
                  <Link
                    href={`/api/social/${p.value}/connect`}
                    className={buttonVariants({ variant: "default", size: "sm" })}
                  >
                    Connect
                  </Link>
                ) : (
                  <span className="text-sm text-[var(--color-muted)]">
                    {implemented
                      ? "Add API credentials to enable"
                      : "Coming soon"}
                  </span>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
