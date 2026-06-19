// Brand industries — used in brand onboarding and discovery context.
export const INDUSTRIES = [
  "Fashion & Apparel",
  "Beauty & Cosmetics",
  "Technology",
  "Food & Beverage",
  "Health & Wellness",
  "Travel & Hospitality",
  "Finance & Fintech",
  "Gaming & Entertainment",
  "Education",
  "E-commerce",
  "Automotive",
  "Real Estate",
] as const;

export type Industry = (typeof INDUSTRIES)[number];
