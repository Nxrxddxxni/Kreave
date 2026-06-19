// Creator niches — used in onboarding, profiles, and discovery filters.
export const NICHES = [
  "Fashion",
  "Beauty",
  "Tech",
  "Gaming",
  "Fitness",
  "Food",
  "Travel",
  "Lifestyle",
  "Finance",
  "Education",
  "Music",
  "Comedy",
  "Parenting",
  "Business",
  "Art & Design",
  "Sports",
] as const;

export type Niche = (typeof NICHES)[number];
