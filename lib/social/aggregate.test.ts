import { describe, it, expect } from "vitest";
import { aggregateStats } from "./aggregate";

describe("aggregateStats", () => {
  it("sums followers and averages engagement over non-null rates", () => {
    const result = aggregateStats([
      { followers: 1000, engagement_rate: 4 },
      { followers: 500, engagement_rate: 6 },
    ]);
    expect(result.totalFollowers).toBe(1500);
    expect(result.avgEngagementRate).toBe(5);
    expect(result.platformCount).toBe(2);
  });

  it("ignores null followers and null engagement in the average", () => {
    const result = aggregateStats([
      { followers: null, engagement_rate: null },
      { followers: 200, engagement_rate: 8 },
    ]);
    expect(result.totalFollowers).toBe(200);
    expect(result.avgEngagementRate).toBe(8);
    expect(result.platformCount).toBe(2);
  });

  it("returns null engagement when no rates are present", () => {
    const result = aggregateStats([
      { followers: 100, engagement_rate: null },
    ]);
    expect(result.avgEngagementRate).toBeNull();
  });

  it("handles an empty list", () => {
    const result = aggregateStats([]);
    expect(result).toEqual({
      totalFollowers: 0,
      avgEngagementRate: null,
      platformCount: 0,
    });
  });
});
