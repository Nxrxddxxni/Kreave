import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function BrandCampaignsPage() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Campaigns</h1>
          <p className="text-[var(--color-muted)]">
            Create and manage your campaigns.
          </p>
        </div>
        <Button disabled>New campaign (Phase 3)</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Campaign management is coming</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-[var(--color-muted)]">
          Campaign creation, creator invites, and escrow-funded payments arrive
          in Phase 3.
        </CardContent>
      </Card>
    </div>
  );
}
