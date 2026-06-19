// Mock creators — placeholder content for Phase 0 dashboards/discovery.
// Real data arrives in later phases via social API sync.

export interface MockCreator {
  id: string;
  displayName: string;
  location: string;
  niches: string[];
  totalFollowers: number;
  avgEngagementRate: number;
  minRateUsd: number;
  maxRateUsd: number;
  platforms: { platform: string; followers: number }[];
}

export const MOCK_CREATORS: MockCreator[] = [
  {
    id: "c1",
    displayName: "Amara Okafor",
    location: "Lagos, Nigeria",
    niches: ["Fashion", "Lifestyle"],
    totalFollowers: 412000,
    avgEngagementRate: 4.8,
    minRateUsd: 300,
    maxRateUsd: 1200,
    platforms: [
      { platform: "instagram", followers: 280000 },
      { platform: "tiktok", followers: 132000 },
    ],
  },
  {
    id: "c2",
    displayName: "Diego Martins",
    location: "São Paulo, Brazil",
    niches: ["Tech", "Gaming"],
    totalFollowers: 980000,
    avgEngagementRate: 6.1,
    minRateUsd: 800,
    maxRateUsd: 3500,
    platforms: [
      { platform: "youtube", followers: 720000 },
      { platform: "x", followers: 260000 },
    ],
  },
  {
    id: "c3",
    displayName: "Priya Nair",
    location: "Mumbai, India",
    niches: ["Beauty", "Wellness"],
    totalFollowers: 156000,
    avgEngagementRate: 7.4,
    minRateUsd: 150,
    maxRateUsd: 700,
    platforms: [
      { platform: "instagram", followers: 120000 },
      { platform: "youtube", followers: 36000 },
    ],
  },
];
