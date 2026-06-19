// Kreave domain types — shared across the app.

export type Role = "creator" | "brand";

export type Platform = "youtube" | "instagram" | "tiktok" | "x" | "facebook";

export type CampaignStatus = "draft" | "active" | "completed" | "cancelled";

export type CollaborationStatus =
  | "invited"
  | "applied"
  | "accepted"
  | "rejected"
  | "completed";

export type EscrowStatus =
  | "pending"
  | "funded"
  | "released"
  | "refunded"
  | "disputed";

export interface Profile {
  id: string;
  role: Role;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  website: string | null;
  created_at: string;
}

export interface CreatorProfile {
  id: string;
  niche: string[] | null;
  min_rate_usd: number | null;
  max_rate_usd: number | null;
  is_available: boolean;
  total_followers: number | null;
  avg_engagement_rate: number | null;
}

export interface BrandProfile {
  id: string;
  company_name: string | null;
  industry: string | null;
  website: string | null;
  verified: boolean;
}

export interface SocialAccount {
  id: string;
  creator_id: string;
  platform: Platform;
  username: string | null;
  followers: number | null;
  engagement_rate: number | null;
  last_synced_at: string | null;
}

export interface Campaign {
  id: string;
  brand_id: string;
  title: string | null;
  description: string | null;
  budget_ngn: number | null;
  deliverables: string | null;
  platforms: string[] | null;
  status: CampaignStatus;
  deadline: string | null;
  created_at: string;
}
