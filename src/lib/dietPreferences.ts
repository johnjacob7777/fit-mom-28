export type DietPreference =
  | "vegetarian"
  | "eggs_only"
  | "non_vegetarian"
  | "dairy_free";

export type PostpartumTimeframe =
  | "0_6_weeks"
  | "6_12_weeks"
  | "3_12_months"
  | "1_plus_year";

export const DIET_OPTIONS: {
  id: DietPreference;
  label: string;
  shortLabel: string;
  desc: string;
}[] = [
  {
    id: "vegetarian",
    label: "Pure Veg",
    shortLabel: "Pure Veg",
    desc: "Paneer, moong & besan chilla, rajma/chana, tofu/soya bhurji, dals & sabzis",
  },
  {
    id: "eggs_only",
    label: "Eggetarian",
    shortLabel: "Eggetarian",
    desc: "Wholesome eggs, dals, paneer, vegetables & comforting home carbs",
  },
  {
    id: "non_vegetarian",
    label: "Non-Veg",
    shortLabel: "Non-Veg",
    desc: "Lean chicken, fish, eggs, nourishing dals, soups & veggies",
  },
  {
    id: "dairy_free",
    label: "Dairy-Free",
    shortLabel: "Dairy-Free",
    desc: "Tofu/soya bhurji, almond/coconut milk, olive oil, hummus, dals & veggies",
  },
];

export const POSTPARTUM_TIMEFRAMES: {
  id: PostpartumTimeframe;
  label: string;
}[] = [
  { id: "0_6_weeks", label: "0–6 Weeks" },
  { id: "6_12_weeks", label: "6–12 Weeks" },
  { id: "3_12_months", label: "3–12 Months" },
  { id: "1_plus_year", label: "1+ Year" },
];
