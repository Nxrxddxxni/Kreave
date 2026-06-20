import type { Platform } from "@/types";
import type { SocialProvider } from "./types";
import { youtubeProvider } from "./youtube";

// Registry of implemented providers. Platforms absent here are "coming soon".
const PROVIDERS: Partial<Record<Platform, SocialProvider>> = {
  youtube: youtubeProvider,
};

export function getProvider(platform: Platform): SocialProvider | null {
  return PROVIDERS[platform] ?? null;
}

// A platform is connectable only if it's implemented AND its creds are present.
export function isPlatformConfigured(platform: Platform): boolean {
  const provider = PROVIDERS[platform];
  return Boolean(provider?.isConfigured());
}

export function isPlatformImplemented(platform: Platform): boolean {
  return platform in PROVIDERS;
}
