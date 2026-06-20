import type { Platform } from "@/types";

// OAuth tokens returned by a provider after code exchange / refresh.
export interface TokenSet {
  accessToken: string;
  refreshToken?: string | null;
  expiresAt?: Date | null;
}

// Normalized stats pulled from a platform's API.
export interface ProviderStats {
  platformUserId: string;
  username: string;
  followers: number;
  engagementRate: number | null;
  postsCount: number | null;
  avgViews: number | null;
  avgLikes: number | null;
  avgComments: number | null;
}

// Common contract every social platform implements.
export interface SocialProvider {
  platform: Platform;
  // Whether the platform's OAuth credentials are configured in the environment.
  isConfigured(): boolean;
  // Build the provider's OAuth authorize URL.
  getAuthUrl(state: string): string;
  // Exchange an authorization code for tokens.
  exchangeCode(code: string): Promise<TokenSet>;
  // Pull normalized stats using a valid access token.
  fetchStats(tokens: TokenSet): Promise<ProviderStats>;
  // Refresh an expired access token (if the platform supports it).
  refresh?(refreshToken: string): Promise<TokenSet>;
}

export function redirectUri(platform: Platform): string {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return `${base}/api/social/${platform}/callback`;
}
