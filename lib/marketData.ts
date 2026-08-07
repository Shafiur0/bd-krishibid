// Market-domain helpers shared by the farmer and admin price pages.
//
// Prices are stored canonically as ৳/kg (the `price_per_kg` column). Grain is
// traded by the মণ (maund) in practice, so that figure is derived for display
// only — nothing is persisted in maunds.

export const KG_PER_MAUND = 40;

/** Crops Bangladeshi farmers normally trade by the মণ rather than by the kg. */
export const GRAIN_CROPS = ["ধান", "গম", "ভুট্টা"];

export function isGrainCrop(cropName: string): boolean {
  return GRAIN_CROPS.includes(cropName);
}

export function toMaund(pricePerKg: number): number {
  return Math.round(pricePerKg * KG_PER_MAUND);
}

export type TrendDirection = "rising" | "falling" | "stable";

/**
 * Direction of a price series, oldest point first. Movement under 2% counts as
 * stable so ordinary noise is not reported to farmers as a real trend.
 */
export function trendDirection(points: { price_per_kg: number }[]): TrendDirection {
  if (!points || points.length < 2) return "stable";

  const first = points[0].price_per_kg;
  const last = points[points.length - 1].price_per_kg;
  if (!first) return "stable";

  const change = (last - first) / first;
  if (change > 0.02) return "rising";
  if (change < -0.02) return "falling";
  return "stable";
}
