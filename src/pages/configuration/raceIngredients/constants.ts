export const amountFields = [
  { key: "hc_amount", unit: "g" },
  { key: "sodium_amount", unit: "mg" },
  { key: "caffeine_amount", unit: "mg" },
  { key: "liquid_amount", unit: "ml" },
] as const;

export type AmountKey = (typeof amountFields)[number]["key"];

// Los que puede elegir el nutricionista. El bucket race_ingredients acepta png, jpeg y webp: los svg
// se convierten a png antes de subirlos (resizeImage)
export const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
