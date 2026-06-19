// Mock campaigns — placeholder content for Phase 0 brand dashboard.
// Real campaigns are created in Phase 3.

export interface MockCampaign {
  id: string;
  title: string;
  status: "draft" | "active" | "completed";
  budgetNgn: number; // kobo
  platforms: string[];
  collaborators: number;
  deadline: string;
}

export const MOCK_CAMPAIGNS: MockCampaign[] = [
  {
    id: "m1",
    title: "Spring Collection Launch",
    status: "active",
    budgetNgn: 5_000_000_00,
    platforms: ["instagram", "tiktok"],
    collaborators: 3,
    deadline: "2026-07-15",
  },
  {
    id: "m2",
    title: "App Beta Buzz",
    status: "draft",
    budgetNgn: 2_500_000_00,
    platforms: ["youtube", "x"],
    collaborators: 0,
    deadline: "2026-08-01",
  },
];
