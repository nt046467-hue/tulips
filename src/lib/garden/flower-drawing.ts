// Canvas drawing functions for flowers, stems, leaves, and bloom.
//
// BOUQUET MODEL (matches the source video):
// Every flower shares a root at (baseX, baseY) near the canvas bottom-center.
// The stem is a quadratic Bezier from base → tipX,tipY with a natural bend.
// During growth we walk the Bezier with quadBezier() and draw only the
// portion that has "grown" so far. Leaves sprout at fixed t-positions along
// the stem. The bloom opens at the tip after the stem completes.
// Once fully grown, the whole flower sways gently around its base point.

import {
  FLOWER_CONFIGS,
  TULIP_VARIANTS,
  type FlowerConfig,
  type FlowerPalette,
  type FlowerSpecies,
  type PlantedFlower,
  type GrowthStage,
  STAGE_THRESHOLDS,
  bloomProgress,
  easeOutBack,
  easeOutCubic,
  quadBezier,
  stemProgress,
} from './flower-types';

/**
 * Determine which growth stage a flower is in based on overall progress.
 */
export function stageFor(stemT: number, bloomT: number): GrowthStage {
  if (stemT < STAGE_THRESHOLDS.stem) return 'seed';
  if (stemT < 1) return stemT < STAGE_THRESHOLDS.leaf ? 'stem' : 'leaf';
  if (bloomT <= 0) return 'bud';
  return 'bloom';
}

/**
 * Draw the entire flower: stem (partial Bezier), leaves along it, bloom at tip.
 * Idle sway is applied as a rotation around the base point.
 */
export function drawFlower(
  ctx: CanvasRenderingContext2D,
  flower: PlantedFlower,
  now: number,
  screenScale: number,
) {
  const baseCfg = FLOWER_CONFIGS[flower.species];
  // For tulips, swap in the color-variant palette so each tulip keeps its
  // own color (pink, red, yellow, white, purple, orange, coral...).
  const variantPalette: FlowerPalette | undefined =
    flower.species === 'tulip'
      ? TULIP_VARIANTS[flower.tulipVariant]?.palette
      : undefined;
  const cfg: FlowerConfig =
    variantPalette && flower.species === 'tulip'
      ? { ...baseCfg, palette: variantPalette }
      : baseCfg;
  const s = flower.scale * screenScale;

  const stemT = stemProgress(flower, now);
  const bloomT = bloomProgress(flower, now);

  // Idle wind sway — rotation around the base point. Small amplitude (~0.03 rad).
  const swayAngle =
    Math.sin((now / 1000) * flower.swaySpeed + flower.swayPhase) * 0.035;

  // Bezier control points.
  const p0 = { x: flower.baseX, y: flower.baseY };
  const p2 = { x: flower.tipX, y: flower.tipY };
  // Control point sits at the midpoint, offset horizontally for a natural bend.
  const midX = (p0.x + p2.x) / 2 + flower.curveBias;
  const midY = (p0.y + p2.y) / 2;
  const p1 = { x: midX, y: midY };

  ctx.save();

  // Rotate the whole flower around its base for sway.
  ctx.translate(flower.baseX, flower.baseY);
  ctx.rotate(swayAngle);
  ctx.translate(-flower.baseX, -flower.baseY);

  // 1) Stem — draw the Bezier from t=0 up to t=stemT (with eased growth).
  if (stemT > 0) {
    drawStemSegment(ctx, p0, p1, p2, easeOutCubic(stemT), cfg, s);
  }

  // 2) Leaves — sprout at fixed t-positions once the stem has grown past them.
  if (stemT > 0.2) {
    for (const leaf of flower.leaves) {
      if (stemT < leaf.t) continue;
      // Each leaf has its own mini grow-in once its anchor point is reached.
      const leafElapsed = stemT - leaf.t;
      const leafT = Math.min(1, leafElapsed / 0.2);
      const leafEase = easeOutCubic(leafT);
      const pt = quadBezier(leaf.t, p0, p1, p2);
      drawLeaf(ctx, pt.x, pt.y, pt.tangentAngle, leaf.side, leafEase, leaf.size, cfg, s, now);
    }
  }

  // 3) Bloom — only once the stem is fully grown. Drawn at the tip with wobble.
  if (stemT >= 1 && bloomT > 0) {
    const bloomEase = easeOutBack(bloomT);
    // Small wobble so the bloom doesn't pop in perfectly rigid.
    const wob = Math.sin(now * 0.004 + flower.swayPhase) * 0.04;

    ctx.save();
    ctx.translate(p2.x, p2.y);
    ctx.rotate(flower.rotation + wob);

    // Glow halo behind bloom
    drawGlow(ctx, cfg, s, bloomEase, now, flower.swayPhase);

    // The bloom itself
    drawBloom(ctx, cfg, s, bloomEase, flower.species);

    ctx.restore();
  } else if (stemT >= 0.85 && bloomT === 0) {
    // Tiny unopened bud just as the stem is about to finish.
    const budT = (stemT - 0.85) / 0.15;
    const budSize = 5 * s * easeOutCubic(budT);
    ctx.save();
    ctx.translate(p2.x, p2.y);
    ctx.fillStyle = cfg.palette.petalDark;
    ctx.beginPath();
    ctx.ellipse(0, 0, budSize * 0.7, budSize, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cfg.stemColor;
    ctx.beginPath();
    ctx.ellipse(0, budSize * 0.55, budSize * 0.5, budSize * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw the stem as a partial quadratic Bezier from p0 to p2 (via p1),
 * only up to parameter `t` (0..1). Uses many small segments for a smooth stroke.
 */
function drawStemSegment(
  ctx: CanvasRenderingContext2D,
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  t: number,
  cfg: FlowerConfig,
  s: number,
) {
  if (t <= 0) return;
  const segments = Math.max(8, Math.ceil(40 * t));
  const stemWidth = Math.max(1.5, 3.2 * s);

  // Build the partial path.
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  for (let i = 1; i <= segments; i++) {
    const tt = (i / segments) * t;
    const pt = quadBezier(tt, p0, p1, p2);
    ctx.lineTo(pt.x, pt.y);
  }

  // Outer stem stroke.
  ctx.strokeStyle = cfg.stemColor;
  ctx.lineWidth = stemWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Inner darker line for depth (thinner).
  ctx.strokeStyle = cfg.stemColorDark;
  ctx.lineWidth = Math.max(0.8, stemWidth * 0.35);
  ctx.stroke();
}

/**
 * Draw a single leaf at a given point, oriented along the stem tangent.
 */
function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tangentAngle: number,
  side: 1 | -1,
  growT: number,
  sizeFactor: number,
  cfg: FlowerConfig,
  s: number,
  now: number,
) {
  // Leaf points outward from the stem, perpendicular to the tangent.
  const baseAngle = tangentAngle + side * (Math.PI / 2.4);
  // Subtle wind flutter on the leaf itself.
  const flutter = Math.sin(now * 0.0011 + x * 0.01) * 0.06;
  const angle = baseAngle + flutter;

  const len = 24 * s * sizeFactor * growT;
  const w = 9 * s * sizeFactor * growT;
  if (len < 1) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Leaf shape — almond/blade, tapered at both ends.
  const grad = ctx.createLinearGradient(0, 0, len, 0);
  grad.addColorStop(0, cfg.leafColorDark);
  grad.addColorStop(0.45, cfg.leafColor);
  grad.addColorStop(1, cfg.leafColorDark);
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.35, -w, len, 0);
  ctx.quadraticCurveTo(len * 0.35, w, 0, 0);
  ctx.closePath();
  ctx.fill();

  // Central vein.
  ctx.strokeStyle = cfg.leafColorDark;
  ctx.lineWidth = Math.max(0.6, 0.8 * s);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len * 0.85, 0);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw the glow halo behind the bloom.
 */
function drawGlow(
  ctx: CanvasRenderingContext2D,
  cfg: FlowerConfig,
  s: number,
  bloomEase: number,
  now: number,
  phase: number,
) {
  const pulse = 0.85 + 0.15 * Math.sin(now * 0.002 + phase);
  const radius = cfg.bloomRadius * s * 2.6 * bloomEase * pulse;
  if (radius <= 0) return;

  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  grad.addColorStop(0, cfg.palette.glow);
  grad.addColorStop(0.45, cfg.palette.glow.replace(/[\d.]+\)$/, '0.12)'));
  grad.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw the bloom (petals + center) for a given species.
 */
function drawBloom(
  ctx: CanvasRenderingContext2D,
  cfg: FlowerConfig,
  s: number,
  bloomEase: number,
  species: FlowerSpecies,
) {
  const r = cfg.bloomRadius * s * bloomEase;
  if (r <= 0.5) return;

  // Soft glow shadow on the bloom itself (matches the clip's shadowBlur aesthetic).
  ctx.save();
  ctx.shadowColor = cfg.palette.glow;
  ctx.shadowBlur = 18 * cfg.glowStrength * s;

  switch (species) {
    case 'lily':
      drawLily(ctx, cfg, r);
      break;
    case 'tulip':
      drawTulipBud(ctx, cfg, r);
      break;
    case 'sunflower':
      drawSunflower(ctx, cfg, r);
      break;
    case 'poppy':
      drawPoppy(ctx, cfg, r);
      break;
    case 'daisy':
      drawDaisy(ctx, cfg, r);
      break;
    case 'lavender':
      drawLavender(ctx, cfg, r);
      break;
  }
  ctx.restore();
}

/**
 * Generic petal renderer — radial gradient fill, bezier outlines, rotated
 * evenly around the center.
 */
function drawPetals(
  ctx: CanvasRenderingContext2D,
  cfg: FlowerConfig,
  r: number,
  petalCount: number,
  shape: 'oval' | 'pointed' | 'round',
) {
  for (let i = 0; i < petalCount; i++) {
    const angle = (i / petalCount) * Math.PI * 2;
    ctx.save();
    ctx.rotate(angle);

    const len = r * cfg.petalLength;
    const w = r * cfg.petalWidth;

    // Radial gradient (per the clip's aesthetic — never flat color).
    const grad = ctx.createRadialGradient(0, 0, 0, len * 0.5, 0, len);
    grad.addColorStop(0, cfg.palette.petalLight);
    grad.addColorStop(0.5, cfg.palette.petal);
    grad.addColorStop(1, cfg.palette.petalDark);
    ctx.fillStyle = grad;

    ctx.beginPath();
    if (shape === 'pointed') {
      // Long pointed petal (lily) — bezier curves to a sharp tip.
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(len * 0.25, -w, len * 0.75, -w * 0.4, len, 0);
      ctx.bezierCurveTo(len * 0.75, w * 0.4, len * 0.25, w, 0, 0);
    } else if (shape === 'round') {
      ctx.ellipse(len * 0.55, 0, len * 0.55, w * 0.9, 0, 0, Math.PI * 2);
    } else {
      ctx.ellipse(len * 0.5, 0, len * 0.5, w, 0, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.restore();
  }
}

/**
 * Lily — 6 long pointed white petals, soft pink edges, yellow-green center.
 * (The hero flower from the clip.)
 */
function drawLily(ctx: CanvasRenderingContext2D, cfg: FlowerConfig, r: number) {
  drawPetals(ctx, cfg, r, cfg.petalCount, 'pointed');

  // Stamens radiating outward.
  const stamenR = r * cfg.centerRadius;
  ctx.strokeStyle = cfg.palette.centerDark;
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * stamenR * 2, Math.sin(a) * stamenR * 2);
    ctx.stroke();
    // Anther dot.
    ctx.fillStyle = cfg.palette.center;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * stamenR * 2, Math.sin(a) * stamenR * 2, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pistil disc.
  ctx.fillStyle = cfg.palette.center;
  ctx.beginPath();
  ctx.arc(0, 0, stamenR * 0.6, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Tulip — an authentic closed-cup tulip with 3 visible petal segments.
 *
 * A real tulip viewed from the front has a characteristic goblet/egg silhouette:
 * narrow at the base (stem), swelling to a belly in the upper third, then
 * closing to a softly rounded top with 3 small "crown" points where the
 * petal tips meet. We render 3 layered petal segments to fake depth:
 *
 *   Layer 1 — Shadow base: the full silhouette in the darkest shade (back wall)
 *   Layer 2 — Left + Right back petals: medium-dark, form the outer cup walls,
 *             tips slightly lower than the center
 *   Layer 3 — Center front petal: the lightest, widest, tallest — the main face
 *   Layer 4 — Vertical center ridge highlight (3D roundness)
 *   Layer 5 — Petal seam shadows (where front overlaps sides)
 *   Layer 6 — Top 3-point crown (the classic tulip "crown")
 *   Layer 7 — Green sepal at the base
 */
function drawTulipBud(ctx: CanvasRenderingContext2D, cfg: FlowerConfig, r: number) {
  // --- Geometry of a classic tulip bloom ---
  const W = r * 0.78; // half-width at the belly (widest point)
  const TOP = -r * 1.15; // tip of the center petal (tallest)
  const SIDE_TOP = -r * 0.92; // tips of the left/right petals (shorter)
  const BELLY_Y = -r * 0.12; // vertical position of the widest point
  const BOTTOM = r * 0.5; // base (narrow, where stem attaches)

  // ─── Layer 1: Shadow base — full silhouette in darkest shade ───────────
  // This is the "back wall" of the cup, visible only as a dark edge behind
  // the petals. Gives the bloom solid depth.
  ctx.fillStyle = cfg.palette.petalDark;
  ctx.beginPath();
  ctx.moveTo(0, TOP);
  ctx.bezierCurveTo(W * 0.45, TOP * 0.8, W * 1.08, BELLY_Y * 0.5, W * 1.0, BELLY_Y);
  ctx.bezierCurveTo(W * 0.95, BOTTOM * 0.2, W * 0.4, BOTTOM * 0.85, 0, BOTTOM);
  ctx.bezierCurveTo(-W * 0.4, BOTTOM * 0.85, -W * 0.95, BOTTOM * 0.2, -W * 1.0, BELLY_Y);
  ctx.bezierCurveTo(-W * 1.08, BELLY_Y * 0.5, -W * 0.45, TOP * 0.8, 0, TOP);
  ctx.closePath();
  ctx.fill();

  // ─── Layer 2: Left + Right back petals (medium-dark) ───────────────────
  // These form the outer cup walls. They peek out beyond the center petal's
  // edges, especially at the belly. Their tips are slightly lower than center.
  const sideGrad = ctx.createLinearGradient(0, SIDE_TOP, 0, BOTTOM);
  sideGrad.addColorStop(0, cfg.palette.petal);
  sideGrad.addColorStop(0.5, cfg.palette.petalDark);
  sideGrad.addColorStop(1, cfg.palette.petalDark);
  ctx.fillStyle = sideGrad;

  // Left back petal — from base, curving out-left, narrowing to a tip
  ctx.beginPath();
  ctx.moveTo(0, BOTTOM * 0.9);
  ctx.bezierCurveTo(-W * 0.5, BOTTOM * 0.5, -W * 1.1, BELLY_Y * 0.3, -W * 1.0, BELLY_Y);
  ctx.bezierCurveTo(-W * 0.85, SIDE_TOP * 0.5, -W * 0.5, SIDE_TOP * 0.85, -W * 0.18, SIDE_TOP);
  // Inner edge: back down toward center, slightly inset from the center petal
  ctx.bezierCurveTo(-W * 0.28, SIDE_TOP * 0.5, -W * 0.35, BOTTOM * 0.3, -W * 0.12, BOTTOM * 0.7);
  ctx.bezierCurveTo(-W * 0.08, BOTTOM * 0.85, -W * 0.04, BOTTOM * 0.9, 0, BOTTOM * 0.9);
  ctx.closePath();
  ctx.fill();

  // Right back petal — mirror
  ctx.beginPath();
  ctx.moveTo(0, BOTTOM * 0.9);
  ctx.bezierCurveTo(W * 0.5, BOTTOM * 0.5, W * 1.1, BELLY_Y * 0.3, W * 1.0, BELLY_Y);
  ctx.bezierCurveTo(W * 0.85, SIDE_TOP * 0.5, W * 0.5, SIDE_TOP * 0.85, W * 0.18, SIDE_TOP);
  ctx.bezierCurveTo(W * 0.28, SIDE_TOP * 0.5, W * 0.35, BOTTOM * 0.3, W * 0.12, BOTTOM * 0.7);
  ctx.bezierCurveTo(W * 0.08, BOTTOM * 0.85, W * 0.04, BOTTOM * 0.9, 0, BOTTOM * 0.9);
  ctx.closePath();
  ctx.fill();

  // ─── Layer 3: Center front petal (lightest — the main face) ────────────
  // The classic tulip egg shape: rounded shoulders, belly, narrow base.
  // Vertical gradient: light at top → saturated in middle → dark at base.
  const frontGrad = ctx.createLinearGradient(0, TOP, 0, BOTTOM);
  frontGrad.addColorStop(0, cfg.palette.petalLight);
  frontGrad.addColorStop(0.3, cfg.palette.petal);
  frontGrad.addColorStop(0.7, cfg.palette.petal);
  frontGrad.addColorStop(1, cfg.palette.petalDark);
  ctx.fillStyle = frontGrad;

  ctx.beginPath();
  ctx.moveTo(0, TOP); // top tip
  // Right side: down from tip, shoulder rounds out to belly, narrows to base
  ctx.bezierCurveTo(W * 0.38, TOP * 0.82, W * 0.82, BELLY_Y * 0.3, W * 0.72, BELLY_Y);
  ctx.bezierCurveTo(W * 0.68, BOTTOM * 0.25, W * 0.32, BOTTOM * 0.85, 0, BOTTOM);
  // Left side: mirror back up to tip
  ctx.bezierCurveTo(-W * 0.32, BOTTOM * 0.85, -W * 0.68, BOTTOM * 0.25, -W * 0.72, BELLY_Y);
  ctx.bezierCurveTo(-W * 0.82, BELLY_Y * 0.3, -W * 0.38, TOP * 0.82, 0, TOP);
  ctx.closePath();
  ctx.fill();

  // ─── Layer 4: Vertical center ridge highlight (3D roundness) ───────────
  // A soft light stripe down the middle of the front petal — mimics how light
  // catches the rounded curve of a real tulip petal.
  const highlightGrad = ctx.createLinearGradient(-W * 0.18, 0, W * 0.18, 0);
  highlightGrad.addColorStop(0, 'rgba(255,255,255,0)');
  highlightGrad.addColorStop(0.5, 'rgba(255,255,255,0.28)');
  highlightGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = highlightGrad;
  ctx.beginPath();
  ctx.moveTo(0, TOP * 0.92);
  ctx.bezierCurveTo(W * 0.14, TOP * 0.4, W * 0.12, BOTTOM * 0.3, 0, BOTTOM * 0.85);
  ctx.bezierCurveTo(-W * 0.12, BOTTOM * 0.3, -W * 0.14, TOP * 0.4, 0, TOP * 0.92);
  ctx.closePath();
  ctx.fill();

  // ─── Layer 5: Petal seam shadows ──────────────────────────────────────
  // Where the center front petal overlaps the left/right back petals.
  // These curved shadow lines define the petal boundaries.
  ctx.strokeStyle = cfg.palette.petalDark;
  ctx.lineWidth = 1.1;
  ctx.globalAlpha = 0.4;
  // Left seam — curves from near the top down to the base
  ctx.beginPath();
  ctx.moveTo(-W * 0.06, TOP * 0.85);
  ctx.bezierCurveTo(-W * 0.28, TOP * 0.3, -W * 0.42, BELLY_Y, -W * 0.2, BOTTOM * 0.75);
  ctx.stroke();
  // Right seam — mirror
  ctx.beginPath();
  ctx.moveTo(W * 0.06, TOP * 0.85);
  ctx.bezierCurveTo(W * 0.28, TOP * 0.3, W * 0.42, BELLY_Y, W * 0.2, BOTTOM * 0.75);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // ─── Layer 6: Top 3-point crown ───────────────────────────────────────
  // The classic tulip top: the center petal's tip is flanked by two slight
  // notches where the side petals' tips meet it. We draw small dark notches.
  ctx.fillStyle = cfg.palette.petalDark;
  ctx.globalAlpha = 0.35;
  // Left notch
  ctx.beginPath();
  ctx.moveTo(-W * 0.04, TOP * 0.95);
  ctx.lineTo(-W * 0.14, SIDE_TOP * 0.95);
  ctx.lineTo(-W * 0.02, SIDE_TOP * 0.7);
  ctx.closePath();
  ctx.fill();
  // Right notch
  ctx.beginPath();
  ctx.moveTo(W * 0.04, TOP * 0.95);
  ctx.lineTo(W * 0.14, SIDE_TOP * 0.95);
  ctx.lineTo(W * 0.02, SIDE_TOP * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // A tiny dark tip on the center petal to suggest the petal's pointed apex
  ctx.fillStyle = cfg.palette.petalDark;
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.ellipse(0, TOP * 0.95, W * 0.05, r * 0.04, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // ─── Layer 7: Green sepal at the base ─────────────────────────────────
  // Where the stem meets the bud — a small green calyx.
  const sepalGrad = ctx.createLinearGradient(0, BOTTOM * 0.5, 0, BOTTOM * 1.4);
  sepalGrad.addColorStop(0, cfg.palette.petalDark);
  sepalGrad.addColorStop(0.4, '#5A8A48');
  sepalGrad.addColorStop(1, '#3A6B2E');
  ctx.fillStyle = sepalGrad;
  ctx.beginPath();
  ctx.ellipse(0, BOTTOM * 0.92, W * 0.38, r * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Sunflower — 16 short rounded golden petals around a large dark brown disc
 * with subtle radial texture (concentric dots).
 */
function drawSunflower(ctx: CanvasRenderingContext2D, cfg: FlowerConfig, r: number) {
  // Two staggered layers of petals for fullness.
  drawPetals(ctx, cfg, r, cfg.petalCount, 'pointed');
  ctx.save();
  ctx.rotate(Math.PI / cfg.petalCount);
  drawPetals(ctx, cfg, r * 0.85, cfg.petalCount, 'pointed');
  ctx.restore();

  // Center disc — dark brown with radial gradient.
  const centerR = r * cfg.centerRadius;
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, centerR);
  grad.addColorStop(0, '#7A4A1E');
  grad.addColorStop(0.6, cfg.palette.center);
  grad.addColorStop(1, cfg.palette.centerDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, centerR, 0, Math.PI * 2);
  ctx.fill();

  // Seed dots — Fibonacci-ish spiral pattern.
  ctx.fillStyle = cfg.palette.centerDark;
  for (let i = 0; i < 30; i++) {
    const a = i * 2.39996; // golden angle
    const rad = centerR * Math.sqrt(i / 30) * 0.95;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rad, Math.sin(a) * rad, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Poppy — 5 rounded red petals with a glowing orange-yellow heart.
 * The glow on the center is boosted (per the clip — "small glowing center").
 */
function drawPoppy(ctx: CanvasRenderingContext2D, cfg: FlowerConfig, r: number) {
  drawPetals(ctx, cfg, r, cfg.petalCount, 'round');

  // Glowing center — extra shadowBlur for the "glow" effect.
  ctx.save();
  ctx.shadowColor = cfg.palette.center;
  ctx.shadowBlur = 12;
  const centerR = r * cfg.centerRadius;
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, centerR);
  grad.addColorStop(0, '#FFE08A');
  grad.addColorStop(0.5, cfg.palette.center);
  grad.addColorStop(1, cfg.palette.centerDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, centerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDaisy(ctx: CanvasRenderingContext2D, cfg: FlowerConfig, r: number) {
  drawPetals(ctx, cfg, r, cfg.petalCount, 'oval');

  const centerR = r * cfg.centerRadius;
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, centerR);
  grad.addColorStop(0, cfg.palette.center);
  grad.addColorStop(1, cfg.palette.centerDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, centerR, 0, Math.PI * 2);
  ctx.fill();
}

function drawLavender(ctx: CanvasRenderingContext2D, cfg: FlowerConfig, r: number) {
  drawPetals(ctx, cfg, r * 0.7, cfg.petalCount, 'oval');

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const dist = r * 0.3 * (i % 2 === 0 ? 1 : 0.5);
    ctx.fillStyle = i % 2 === 0 ? cfg.palette.petal : cfg.palette.petalDark;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = cfg.palette.centerDark;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.15, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Compute the screen-scale factor based on viewport dimensions.
 * Matches the clip's `SC = clamp(min(W,H)/700, 0.6, 1.4)`.
 */
export function getScreenScale(viewportMin: number): number {
  return Math.max(0.6, Math.min(1.4, viewportMin / 700));
}

// ─── GRASS GROUND ────────────────────────────────────────────────────────

export interface GrassBlade {
  x: number; // root x position
  height: number; // blade length
  baseWidth: number; // blade width at the base (tapers to a point)
  lean: number; // horizontal lean factor (-1..1)
  phase: number; // sway animation phase
  swaySpeed: number;
  swayAmount: number; // how many px this blade sways (varies by layer)
  colorVariant: number; // 0..3 — picks a green shade
  layer: number; // 0 = deep back (darkest, blurred), 1 = mid, 2 = front (brightest)
  curl: number; // how much the tip curls (0..1)
}

/**
 * Generate a field of grass blades across the ground area.
 * `baseY` is the ground line — blades grow UPWARD from here.
 * Three layers: deep back (short/dark/blurry), mid, front (tall/bright/sharp).
 */
export function generateGrassField(
  w: number,
  baseY: number,
  groundHeight: number,
  rng: () => number = Math.random,
): GrassBlade[] {
  const blades: GrassBlade[] = [];
  // Dense grass across 3 layers, capped so very wide screens don't generate
  // thousands of blades (this field is now baked once into an offscreen
  // layer — see buildGrassLayer — so the cap mainly bounds bake time/memory,
  // not per-frame cost, but keeping it sane is still good practice).
  const layerCounts = [
    Math.min(220, Math.floor(w / 2.8)), // layer 0: deep back — many short blades
    Math.min(170, Math.floor(w / 3.5)), // layer 1: mid
    Math.min(120, Math.floor(w / 5)), // layer 2: front — fewer but taller
  ];
  const layerConfigs = [
    { heightRange: [8, 18] as const, widthRange: [1.0, 1.8] as const, sway: 1.5 },
    { heightRange: [14, 28] as const, widthRange: [1.4, 2.4] as const, sway: 2.5 },
    { heightRange: [22, 42] as const, widthRange: [1.8, 3.2] as const, sway: 3.5 },
  ];

  for (let layer = 0; layer < 3; layer++) {
    const cfg = layerConfigs[layer];
    const count = layerCounts[layer];
    for (let i = 0; i < count; i++) {
      blades.push({
        x: rng() * w,
        height: cfg.heightRange[0] + rng() * (cfg.heightRange[1] - cfg.heightRange[0]),
        baseWidth: cfg.widthRange[0] + rng() * (cfg.widthRange[1] - cfg.widthRange[0]),
        lean: (rng() - 0.5) * 0.9,
        phase: rng() * Math.PI * 2,
        swaySpeed: 0.3 + rng() * 0.5,
        swayAmount: cfg.sway,
        colorVariant: Math.floor(rng() * 4),
        layer,
        curl: rng() * 0.4,
      });
    }
  }
  // Sort: deep back first (drawn first, behind), front last (on top)
  blades.sort((a, b) => a.layer - b.layer);
  return blades;
}

// Four green color variants — from deep forest to bright lime.
const GRASS_COLORS = [
  { base: '#3A6B2A', dark: '#284A1C', light: '#4F8A3E' }, // deep forest
  { base: '#4F8A3E', dark: '#356B2A', light: '#6BA84F' }, // medium green
  { base: '#5BA14A', dark: '#3F7A33', light: '#7BC15F' }, // bright green
  { base: '#6BCC4A', dark: '#4F8A3E', light: '#8FD966' }, // lime highlight
];

/**
 * Bake the grassy ground — dark green→black gradient base + 3 layers of
 * tapered grass blades (with blur on the back layer) — into an offscreen
 * canvas ONCE. This used to be redrawn from scratch every single animation
 * frame, recreating hundreds of canvas gradients and re-applying an
 * expensive blur filter 60 times a second, which was the main cause of lag,
 * especially on mobile. Now it's painted once on load/resize, and every
 * frame just composites that finished image (one drawImage call).
 */
export function buildGrassLayer(
  w: number,
  h: number,
  baseY: number,
  blades: GrassBlade[],
  screenScale: number,
  dpr: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(w * dpr));
  canvas.height = Math.max(1, Math.floor(h * dpr));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const s = Math.max(0.8, screenScale);

  // 1) Dark green → near-black gradient base under the grass line.
  const baseGrad = ctx.createLinearGradient(0, baseY - 5, 0, h);
  baseGrad.addColorStop(0, 'rgba(20, 40, 18, 0.5)');
  baseGrad.addColorStop(0.2, 'rgba(12, 28, 10, 0.8)');
  baseGrad.addColorStop(0.6, 'rgba(6, 14, 4, 0.95)');
  baseGrad.addColorStop(1, '#020100');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, baseY - 5, w, h - baseY + 5);

  // 2) Soft warm horizon glow (where soil meets sky)
  const horizonGlow = ctx.createLinearGradient(0, baseY - 15, 0, baseY + 20);
  horizonGlow.addColorStop(0, 'rgba(255, 160, 100, 0)');
  horizonGlow.addColorStop(0.4, 'rgba(200, 100, 60, 0.1)');
  horizonGlow.addColorStop(1, 'rgba(80, 30, 10, 0)');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, baseY - 15, w, 35);

  // 3) Draw grass blades layer by layer (baked at rest — no per-frame sway;
  //    a cheap whole-layer shear is applied at composite time instead).
  let currentLayer = -1;
  for (const blade of blades) {
    if (blade.layer !== currentLayer) {
      currentLayer = blade.layer;
      if (currentLayer === 0) {
        ctx.filter = 'blur(2px)';
        ctx.globalAlpha = 0.7;
      } else if (currentLayer === 1) {
        ctx.filter = 'blur(0.5px)';
        ctx.globalAlpha = 0.9;
      } else {
        ctx.filter = 'none';
        ctx.globalAlpha = 1;
      }
    }

    const colors = GRASS_COLORS[blade.colorVariant];
    const bh = blade.height * s;
    const bw = blade.baseWidth * s;
    const tipX = blade.x + blade.lean * bh * 0.4;
    const tipY = baseY - bh;
    const midX = blade.x + blade.lean * bh * 0.15 + blade.curl * bw * 2;
    const midY = baseY - bh * 0.5;

    const halfW = bw / 2;
    const grad = ctx.createLinearGradient(blade.x, baseY, tipX, tipY);
    grad.addColorStop(0, colors.dark);
    grad.addColorStop(0.5, colors.base);
    grad.addColorStop(1, colors.light);
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(blade.x - halfW, baseY);
    ctx.quadraticCurveTo(midX - halfW * 0.5, midY, tipX, tipY);
    ctx.quadraticCurveTo(midX + halfW * 0.5, midY, blade.x + halfW, baseY);
    ctx.closePath();
    ctx.fill();
  }

  ctx.filter = 'none';
  ctx.globalAlpha = 1;

  // 4) Soft dark band at the very bottom edge to anchor everything
  const anchorGrad = ctx.createLinearGradient(0, h - 40, 0, h);
  anchorGrad.addColorStop(0, 'rgba(0,0,0,0)');
  anchorGrad.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = anchorGrad;
  ctx.fillRect(0, h - 40, w, 40);

  return canvas;
}

/**
 * Composite the pre-baked grass layer every frame — just one drawImage call
 * plus a very cheap whole-field shear for a subtle "breeze" feel, instead of
 * redrawing every blade individually.
 */
export function drawGrassLayer(
  ctx: CanvasRenderingContext2D,
  layer: HTMLCanvasElement,
  w: number,
  h: number,
  now: number,
) {
  const shear = Math.sin(now * 0.00055) * 0.012;
  ctx.save();
  ctx.transform(1, 0, shear, 1, 0, 0);
  ctx.drawImage(layer, 0, 0, w, h);
  ctx.restore();
}
