import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function CreatorCampaignsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Campaigns</h1>
        <p className="text-[var(--color-muted)]">
          Brand collaborations you&apos;re part of.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>No collaborations yet</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-[var(--color-muted)]">
          When brands invite you to campaigns, they&apos;ll show up here.
          Collaboration and escrow flows arrive in a later phase.
        </CardContent>
      </Card>
    </div>
  );
}
