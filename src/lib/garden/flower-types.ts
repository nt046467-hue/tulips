// Flower type definitions and configurations for the Infinite Garden.
//
// KEY DESIGN (matches the source video):
// This is a BOUQUET BUILDER, not a flower field. Every flower stem grows
// from a SHARED base point near the bottom-center of the canvas (CX, BASE)
// and reaches toward its own bloom tip (tipX, tipY). Stems fan out from
// the shared base so the result always reads as one held bouquet.

export type FlowerSpecies =
  | 'lily'
  | 'tulip'
  | 'sunflower'
  | 'poppy'
  | 'daisy'
  | 'lavender';

export interface FlowerPalette {
  petal: string;
  petalDark: string;
  petalLight: string;
  center: string;
  centerDark: string;
  glow: string;
}

export interface FlowerConfig {
  species: FlowerSpecies;
  name: string;
  emoji: string;
  petalCount: number;
  petalLength: number; // relative to bloom radius
  petalWidth: number;
  bloomRadius: number; // base radius in px (scaled by screen)
  hasCenter: boolean;
  centerRadius: number;
  palette: FlowerPalette;
  stemColor: string;
  stemColorDark: string;
  leafColor: string;
  leafColorDark: string;
  weight: number; // probability weight when randomly picking
  glowStrength: number; // 0..1 — how strong the shadowBlur glow is
}

export const FLOWER_CONFIGS: Record<FlowerSpecies, FlowerConfig> = {
  // White 6-petal lily, long pointed petals, small yellow-green center.
  // Accent flower — a few of these scattered through the tulip garden.
  lily: {
    species: 'lily',
    name: 'Lily',
    emoji: '🌼',
    petalCount: 6,
    petalLength: 1.55,
    petalWidth: 0.32,
    bloomRadius: 34,
    hasCenter: true,
    centerRadius: 0.22,
    palette: {
      petal: '#FFFFFF',
      petalDark: '#F4D9E0',
      petalLight: '#FFFFFF',
      center: '#E8C24D',
      centerDark: '#A87E1E',
      glow: 'rgba(255, 240, 220, 0.55)',
    },
    stemColor: '#3F6E33',
    stemColorDark: '#274A1F',
    leafColor: '#4F8A3E',
    leafColorDark: '#2F5E26',
    weight: 2,
    glowStrength: 0.7,
  },
  // Closed cup tulip — Karu's favorite flower, DOMINANT species in the garden.
  // The actual color is picked from TULIP_VARIANTS at plant time (see below).
  // The `palette` here is the default pink variant, used as a fallback.
  tulip: {
    species: 'tulip',
    name: 'Tulip',
    emoji: '🌷',
    petalCount: 0, // closed cup — petals drawn directly in drawTulipBud()
    petalLength: 0,
    petalWidth: 0,
    bloomRadius: 32,
    hasCenter: false,
    centerRadius: 0,
    palette: {
      petal: '#D63E78',
      petalDark: '#8E1E4E',
      petalLight: '#FF7BAE',
      center: '#D63E78',
      centerDark: '#8E1E4E',
      glow: 'rgba(255, 130, 180, 0.45)',
    },
    stemColor: '#3F6E33',
    stemColorDark: '#274A1F',
    leafColor: '#4F8A3E',
    leafColorDark: '#2F5E26',
    // Dominant weight — tulips are Karu's favorite, so most flowers in her
    // garden should be tulips (in varied colors).
    weight: 12,
    glowStrength: 0.4,
  },
  // Heaviest visual weight — golden-yellow petals around a dark brown disc.
  sunflower: {
    species: 'sunflower',
    name: 'Sunflower',
    emoji: '🌻',
    petalCount: 16,
    petalLength: 1.25,
    petalWidth: 0.4,
    bloomRadius: 36,
    hasCenter: true,
    centerRadius: 0.5,
    palette: {
      petal: '#FFC93C',
      petalDark: '#E89A1F',
      petalLight: '#FFE08A',
      center: '#5A3315',
      centerDark: '#2E1808',
      glow: 'rgba(255, 201, 60, 0.4)',
    },
    stemColor: '#3F6E33',
    stemColorDark: '#274A1F',
    leafColor: '#4F8A3E',
    leafColorDark: '#2F5E26',
    weight: 1,
    glowStrength: 0.5,
  },
  // Small filler — 5 red petals with a glowing orange-yellow heart.
  poppy: {
    species: 'poppy',
    name: 'Poppy',
    emoji: '🌸',
    petalCount: 5,
    petalLength: 1.1,
    petalWidth: 0.85,
    bloomRadius: 24,
    hasCenter: true,
    centerRadius: 0.28,
    palette: {
      petal: '#D62828',
      petalDark: '#8E1212',
      petalLight: '#FF5252',
      center: '#FFB72B',
      centerDark: '#E08010',
      glow: 'rgba(255, 140, 60, 0.65)',
    },
    stemColor: '#3F6E33',
    stemColorDark: '#274A1F',
    leafColor: '#4F8A3E',
    leafColorDark: '#2F5E26',
    weight: 1,
    glowStrength: 1.0,
  },
  daisy: {
    species: 'daisy',
    name: 'Daisy',
    emoji: '🌸',
    petalCount: 12,
    petalLength: 1.25,
    petalWidth: 0.3,
    bloomRadius: 28,
    hasCenter: true,
    centerRadius: 0.32,
    palette: {
      petal: '#FFFFFF',
      petalDark: '#E0E0E0',
      petalLight: '#FFFFFF',
      center: '#FFB72B',
      centerDark: '#E08010',
      glow: 'rgba(255, 220, 120, 0.4)',
    },
    stemColor: '#3F6E33',
    stemColorDark: '#274A1F',
    leafColor: '#4F8A3E',
    leafColorDark: '#2F5E26',
    weight: 1,
    glowStrength: 0.5,
  },
  lavender: {
    species: 'lavender',
    name: 'Lavender',
    emoji: '💜',
    petalCount: 8,
    petalLength: 1.0,
    petalWidth: 0.5,
    bloomRadius: 26,
    hasCenter: true,
    centerRadius: 0.3,
    palette: {
      petal: '#B57EDC',
      petalDark: '#8E5BC0',
      petalLight: '#D4A8F0',
      center: '#7B4BAA',
      centerDark: '#5A3380',
      glow: 'rgba(181, 126, 220, 0.5)',
    },
    stemColor: '#3F6E33',
    stemColorDark: '#274A1F',
    leafColor: '#4F8A3E',
    leafColorDark: '#2F5E26',
    weight: 1,
    glowStrength: 0.5,
  },
};

/**
 * Tulip color variants — tulips come in many beautiful colors and Karu
 * loves them, so her garden should burst with a full spectrum of tulips.
 * Each variant overrides only the palette; the bud shape stays the same.
 */
export interface TulipVariant {
  name: string;
  palette: FlowerPalette;
}

export const TULIP_VARIANTS: TulipVariant[] = [
  {
    name: 'pink',
    palette: {
      petal: '#D63E78',
      petalDark: '#8E1E4E',
      petalLight: '#FF7BAE',
      center: '#D63E78',
      centerDark: '#8E1E4E',
      glow: 'rgba(255, 130, 180, 0.45)',
    },
  },
  {
    name: 'red',
    palette: {
      petal: '#C81D2E',
      petalDark: '#7A0E1C',
      petalLight: '#FF4D5C',
      center: '#C81D2E',
      centerDark: '#7A0E1C',
      glow: 'rgba(255, 90, 90, 0.45)',
    },
  },
  {
    name: 'yellow',
    palette: {
      petal: '#F2B705',
      petalDark: '#B8860B',
      petalLight: '#FFD84D',
      center: '#F2B705',
      centerDark: '#B8860B',
      glow: 'rgba(255, 220, 80, 0.45)',
    },
  },
  {
    name: 'white',
    palette: {
      petal: '#F8F4EC',
      petalDark: '#D4C9B8',
      petalLight: '#FFFFFF',
      center: '#F8F4EC',
      centerDark: '#D4C9B8',
      glow: 'rgba(255, 245, 220, 0.5)',
    },
  },
  {
    // Soft lilac / light purple — a real tulip color (not neon)
    name: 'lilac',
    palette: {
      petal: '#B89BC9',
      petalDark: '#8A6FA0',
      petalLight: '#D4BFE0',
      center: '#B89BC9',
      centerDark: '#8A6FA0',
      glow: 'rgba(200, 175, 220, 0.45)',
    },
  },
  {
    name: 'orange',
    palette: {
      petal: '#E8731C',
      petalDark: '#A8500C',
      petalLight: '#FF9D4D',
      center: '#E8731C',
      centerDark: '#A8500C',
      glow: 'rgba(255, 150, 60, 0.45)',
    },
  },
  {
    name: 'coral',
    palette: {
      petal: '#FF6B6B',
      petalDark: '#C03A3A',
      petalLight: '#FFA07A',
      center: '#FF6B6B',
      centerDark: '#C03A3A',
      glow: 'rgba(255, 130, 110, 0.45)',
    },
  },
];

/**
 * Pick a random tulip color variant.
 */
export function randomTulipVariant(
  rng: () => number = Math.random,
): number {
  return Math.floor(rng() * TULIP_VARIANTS.length);
}

export const ALL_SPECIES = Object.keys(FLOWER_CONFIGS) as FlowerSpecies[];

/**
 * Pick a random flower species, weighted by each species' weight.
 * Tulips are dominant (Karu's favorite) — ~70% of flowers will be tulips,
 * with the rest as accent flowers (lilies, sunflowers, poppies, etc.).
 */
export function randomSpecies(rng: () => number = Math.random): FlowerSpecies {
  const totalWeight = ALL_SPECIES.reduce(
    (sum, s) => sum + FLOWER_CONFIGS[s].weight,
    0,
  );
  let r = rng() * totalWeight;
  for (const s of ALL_SPECIES) {
    r -= FLOWER_CONFIGS[s].weight;
    if (r <= 0) return s;
  }
  return ALL_SPECIES[0];
}

/**
 * The growth stage of a flower. Drives which parts are rendered.
 * Progress goes from 0 → 1 across these stages.
 */
export type GrowthStage = 'seed' | 'stem' | 'leaf' | 'bud' | 'bloom';

export const STAGE_THRESHOLDS: Record<GrowthStage, number> = {
  seed: 0.0,
  stem: 0.06, // stem starts almost immediately
  leaf: 0.35, // leaves start at 35% (overlaps with stem growth)
  bud: 0.62, // bloom begins at 62%
  bloom: 1.0,
};

/**
 * A planted flower in the bouquet.
 *
 * Coordinates:
 *   baseX, baseY — the SHARED root point (canvas center bottom).
 *   tipX, tipY   — the bloom target (derived from click, clamped to fan band).
 *   stemAngle    — pre-computed angle from base→tip, for fan spread.
 */
export interface PlantedFlower {
  id: number;
  species: FlowerSpecies;
  baseX: number;
  baseY: number;
  tipX: number;
  tipY: number;
  stemAngle: number; // radians, from base to tip
  stemLength: number; // px, pre-computed
  curveBias: number; // horizontal control-point offset for natural bend
  scale: number;
  rotation: number; // bloom rotation jitter
  plantedAt: number; // timestamp ms
  stemGrowMs: number;
  bloomMs: number;
  swayPhase: number; // random phase for wind sway
  swaySpeed: number; // radians/sec-ish
  hueShift: number;
  // For tulips: index into TULIP_VARIANTS (picked at plant time so each
  // tulip keeps its color forever). Ignored for other species.
  tulipVariant: number;
  // Per-stem leaf configuration (positions along stem, sides)
  leaves: Array<{ t: number; side: 1 | -1; size: number }>;
}

/**
 * Compute the current overall growth progress (0..1) for a flower.
 * Spans stemGrowMs + bloomMs.
 */
export function growthProgress(flower: PlantedFlower, now: number): number {
  const total = flower.stemGrowMs + flower.bloomMs;
  const elapsed = now - flower.plantedAt;
  return Math.min(1, elapsed / total);
}

/**
 * Stem-only progress (0..1) — how much of the stem has drawn so far.
 */
export function stemProgress(flower: PlantedFlower, now: number): number {
  const elapsed = now - flower.plantedAt;
  return Math.min(1, elapsed / flower.stemGrowMs);
}

/**
 * Bloom-only progress (0..1) — 0 until stem completes, then 0→1.
 */
export function bloomProgress(flower: PlantedFlower, now: number): number {
  const elapsed = now - flower.plantedAt;
  if (elapsed < flower.stemGrowMs) return 0;
  return Math.min(1, (elapsed - flower.stemGrowMs) / flower.bloomMs);
}

// --- Easing functions ---

/** Ease-out cubic — for natural growth slowdown. */
export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/** Ease-out back — for the bloom "pop". */
export function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/** Smoothstep. */
export function smoothstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/**
 * Walk a quadratic Bezier curve and return the point at parameter t.
 * Used to draw the stem incrementally during growth.
 */
export function quadBezier(
  t: number,
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
): { x: number; y: number; tangentAngle: number } {
  const mt = 1 - t;
  const x = mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x;
  const y = mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y;
  // Tangent direction (derivative) for orienting leaves/bloom
  const dx = 2 * mt * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
  const dy = 2 * mt * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
  const tangentAngle = Math.atan2(dy, dx);
  return { x, y, tangentAngle };
}
