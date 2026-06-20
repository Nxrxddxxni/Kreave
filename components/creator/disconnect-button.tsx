"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { disconnectAccount } from "@/lib/actions/social";
import type { Platform } from "@/types";

export function DisconnectButton({ platform }: { platform: Platform }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (confirm("Disconnect this account? Stored stats will be removed.")) {
          startTransition(() => disconnectAccount(platform));
        }
      }}
    >
      {pending ? "Removing…" : "Disconnect"}
    </Button>
  );
}
