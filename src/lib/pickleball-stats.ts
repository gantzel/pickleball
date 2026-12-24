/** Members of Danish pickleball clubs by age group (association membership figures, 2024 and 2025). */
export const GROUPS = [
  { age: "0–12", a: 29, b: 52 },
  { age: "13–18", a: 109, b: 73 },
  { age: "19–24", a: 84, b: 68 },
  { age: "25–39", a: 177, b: 391 },
  { age: "40–59", a: 507, b: 890 },
  { age: "60–69", a: 271, b: 458 },
  { age: "70+", a: 216, b: 345 },
];
export const TOTAL_A = 1393;
export const TOTAL_B = 2277;
export const pct = (from: number, to: number) => Math.round(((to - from) / from) * 100);
