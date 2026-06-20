import type { SocialProvider, TokenSet, ProviderStats } from "./types";
import { redirectUri } from "./types";

const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const API_BASE = "https://www.googleapis.com/youtube/v3";
const SCOPE = "https://www.googleapis.com/auth/youtube.readonly";

function clientId() {
  return process.env.YOUTUBE_CLIENT_ID ?? "";
}
function clientSecret() {
  return process.env.YOUTUBE_CLIENT_SECRET ?? "";
}

function expiresAt(expiresIn: number | undefined): Date | null {
  if (!expiresIn) return null;
  return new Date(Date.now() + expiresIn * 1000);
}

async function fetchRecentEngagement(
  accessToken: string,
  uploadsPlaylistId: string,
): Promise<Pick<
  ProviderStats,
  "engagementRate" | "avgViews" | "avgLikes" | "avgComments"
> | null> {
  const headers = { Authorization: `Bearer ${accessToken}` };

  const itemsRes = await fetch(
    `${API_BASE}/playlistItems?part=contentDetails&maxResults=10&playlistId=${uploadsPlaylistId}`,
    { headers },
  );
  if (!itemsRes.ok) return null;
  const itemsJson = await itemsRes.json();
  const videoIds: string[] = (itemsJson.items ?? [])
    .map((i: { contentDetails?: { videoId?: string } }) => i.contentDetails?.videoId)
    .filter(Boolean);
  if (videoIds.length === 0) return null;

  const statsRes = await fetch(
    `${API_BASE}/videos?part=statistics&id=${videoIds.join(",")}`,
    { headers },
  );
  if (!statsRes.ok) return null;
  const statsJson = await statsRes.json();
  const videos: { statistics?: Record<string, string> }[] =
    statsJson.items ?? [];
  if (videos.length === 0) return null;

  let views = 0;
  let likes = 0;
  let comments = 0;
  for (const v of videos) {
    views += Number(v.statistics?.viewCount ?? 0);
    likes += Number(v.statistics?.likeCount ?? 0);
    comments += Number(v.statistics?.commentCount ?? 0);
  }
  const n = videos.length;
  const engagementRate =
    views > 0 ? Number((((likes + comments) / views) * 100).toFixed(2)) : null;

  return {
    engagementRate,
    avgViews: Math.round(views / n),
    avgLikes: Math.round(likes / n),
    avgComments: Math.round(comments / n),
  };
}

export const youtubeProvider: SocialProvider = {
  platform: "youtube",

  isConfigured() {
    return Boolean(clientId() && clientSecret());
  },

  getAuthUrl(state: string) {
    const params = new URLSearchParams({
      client_id: clientId(),
      redirect_uri: redirectUri("youtube"),
      response_type: "code",
      scope: SCOPE,
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
      state,
    });
    return `${AUTH_ENDPOINT}?${params.toString()}`;
  },

  async exchangeCode(code: string): Promise<TokenSet> {
    const res = await fetch(TOKEN_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId(),
        client_secret: clientSecret(),
        redirect_uri: redirectUri("youtube"),
        grant_type: "authorization_code",
      }),
    });
    if (!res.ok) {
      throw new Error(`YouTube token exchange failed: ${await res.text()}`);
    }
    const json = await res.json();
    return {
      accessToken: json.access_token,
      refreshToken: json.refresh_token ?? null,
      expiresAt: expiresAt(json.expires_in),
    };
  },

  async refresh(refreshToken: string): Promise<TokenSet> {
    const res = await fetch(TOKEN_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        refresh_token: refreshToken,
        client_id: clientId(),
        client_secret: clientSecret(),
        grant_type: "refresh_token",
      }),
    });
    if (!res.ok) {
      throw new Error(`YouTube token refresh failed: ${await res.text()}`);
    }
    const json = await res.json();
    return {
      accessToken: json.access_token,
      // Google does not return a new refresh token on refresh.
      refreshToken: refreshToken,
      expiresAt: expiresAt(json.expires_in),
    };
  },

  async fetchStats(tokens: TokenSet): Promise<ProviderStats> {
    const res = await fetch(
      `${API_BASE}/channels?part=snippet,statistics,contentDetails&mine=true`,
      { headers: { Authorization: `Bearer ${tokens.accessToken}` } },
    );
    if (!res.ok) {
      throw new Error(`YouTube channels fetch failed: ${await res.text()}`);
    }
    const json = await res.json();
    const channel = json.items?.[0];
    if (!channel) {
      throw new Error("No YouTube channel found for this account");
    }

    const stats = channel.statistics ?? {};
    const followers = Number(stats.subscriberCount ?? 0);
    const postsCount = Number(stats.videoCount ?? 0);
    const totalViews = Number(stats.viewCount ?? 0);
    const uploadsPlaylistId: string | undefined =
      channel.contentDetails?.relatedPlaylists?.uploads;

    // Channel-total average as a baseline.
    let avgViews: number | null =
      postsCount > 0 ? Math.round(totalViews / postsCount) : null;
    let avgLikes: number | null = null;
    let avgComments: number | null = null;
    let engagementRate: number | null = null;

    // Best-effort recent-engagement window (non-fatal if it fails).
    if (uploadsPlaylistId) {
      try {
        const recent = await fetchRecentEngagement(
          tokens.accessToken,
          uploadsPlaylistId,
        );
        if (recent) {
          engagementRate = recent.engagementRate;
          avgViews = recent.avgViews;
          avgLikes = recent.avgLikes;
          avgComments = recent.avgComments;
        }
      } catch {
        // keep channel-total baseline
      }
    }

    return {
      platformUserId: channel.id,
      username: channel.snippet?.title ?? "YouTube channel",
      followers,
      engagementRate,
      postsCount,
      avgViews,
      avgLikes,
      avgComments,
    };
  },
};
