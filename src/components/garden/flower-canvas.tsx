'use client';

import { useCallback, useEffect, useRef } from 'react';
import {
  type PlantedFlower,
  randomSpecies,
  randomTulipVariant,
} from '@/lib/garden/flower-types';
import {
  drawFlower,
  buildGrassLayer,
  drawGrassLayer,
  generateGrassField,
  getScreenScale,
  type GrassBlade,
} from '@/lib/garden/flower-drawing';

interface Star {
  x: number;
  y: number;
  r: number;
  baseAlpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
}

interface FloatingPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  rotationSpeed: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface PetalBurst {
  x: number;
  y: number;
  petals: Array<{
    angle: number;
    speed: number;
    rotation: number;
    rotationSpeed: number;
    size: number;
    color: string;
  }>;
  age: number;
  maxAge: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
}

// How many of the most recently planted flowers stay fully "live" (animated
// with continuous sway every frame). Older flowers get baked into a static
// layer once they finish blooming — see the render loop below — so the
// garden stays smooth no matter how many flowers get planted over time.
const LIVE_FLOWER_LIMIT = 10;

const PETAL_COLORS = [
  '#FFC93C',
  '#FF7BAE',
  '#FFFFFF',
  '#D62828',
  '#B57EDC',
  '#FFA1C2',
];

interface FlowerCanvasProps {
  flowers: PlantedFlower[];
  onPlant: (flower: PlantedFlower) => void;
  onPetalsBurst: () => void;
  groundRatio: number; // 0..1 — where the shared bouquet BASE sits
  interactive: boolean;
}

export default function FlowerCanvas({
  flowers,
  onPlant,
  onPetalsBurst,
  groundRatio,
  interactive,
}: FlowerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Mutable refs so the rAF loop reads the latest values without re-subscribing.
  const flowersRef = useRef<PlantedFlower[]>(flowers);
  const groundRatioRef = useRef(groundRatio);
  const interactiveRef = useRef(interactive);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const starsRef = useRef<Star[]>([]);
  const petalsRef = useRef<FloatingPetal[]>([]);
  const burstsRef = useRef<PetalBurst[]>([]);
  const shootingStarsRef = useRef<ShootingStar[]>([]);
  const grassBladesRef = useRef<GrassBlade[]>([]);
  const grassLayerRef = useRef<HTMLCanvasElement | null>(null);
  const settledCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const settledIdsRef = useRef<Set<number>>(new Set());
  const nextFlowerIdRef = useRef(1);
  const lastPetalSpawnRef = useRef(0);
  const lastShootingStarRef = useRef(0);
  const nextShootingStarDelayRef = useRef(8000 + Math.random() * 7000);

  useEffect(() => {
    flowersRef.current = flowers;
  }, [flowers]);
  useEffect(() => {
    groundRatioRef.current = groundRatio;
  }, [groundRatio]);
  useEffect(() => {
    interactiveRef.current = interactive;
  }, [interactive]);

  // --- Helper functions declared BEFORE any effect that uses them ---

  const initStars = useCallback((w: number, h: number) => {
    // 80–150 stars in the upper region of the canvas.
    const count = Math.min(150, Math.max(80, Math.floor((w * h) / 8000)));
    const stars: Star[] = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h * 0.85,
        r: Math.random() * 1.2 + 0.3,
        baseAlpha: 0.2 + Math.random() * 0.6,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.0008 + Math.random() * 0.002,
      });
    }
    starsRef.current = stars;
  }, []);

  const initGrass = useCallback((w: number, h: number) => {
    // Grass grows upward from the ground line (baseY).
    const baseY = h * groundRatioRef.current;
    const blades = generateGrassField(w, baseY, h - baseY);
    grassBladesRef.current = blades;
    const dpr = sizeRef.current.dpr || 1;
    const screenScale = getScreenScale(Math.min(w, h));
    // Bake once — this used to be redrawn from scratch every frame (hundreds
    // of gradients + a blur filter, 60x/sec), which was the main lag cause.
    grassLayerRef.current = buildGrassLayer(w, h, baseY, blades, screenScale, dpr);
  }, []);

  const spawnPetalBurst = useCallback((x: number, y: number) => {
    const burst: PetalBurst = {
      x,
      y,
      petals: [],
      age: 0,
      maxAge: 1200,
    };
    const count = 8 + Math.floor(Math.random() * 5);
    for (let i = 0; i < count; i++) {
      burst.petals.push({
        angle: (i / count) * Math.PI * 2 + Math.random() * 0.4,
        speed: 60 + Math.random() * 100,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 8,
        size: 5 + Math.random() * 4,
        color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
      });
    }
    burstsRef.current.push(burst);
  }, []);

  const spawnFloatingPetal = useCallback((w: number, _h: number) => {
    const petal: FloatingPetal = {
      x: Math.random() * w,
      y: -10,
      vx: (Math.random() - 0.5) * 30,
      vy: 20 + Math.random() * 30,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 2,
      size: 4 + Math.random() * 5,
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
      alpha: 0.3 + Math.random() * 0.35,
      life: 0,
      maxLife: 8000 + Math.random() * 4000,
    };
    petalsRef.current.push(petal);
  }, []);

  const spawnShootingStar = useCallback((w: number, h: number) => {
    // Start near top-left third, fly diagonally down-right (or random direction).
    const fromLeft = Math.random() < 0.5;
    const star: ShootingStar = {
      x: fromLeft ? -20 : w + 20,
      y: Math.random() * h * 0.4,
      vx: fromLeft ? 280 + Math.random() * 120 : -(280 + Math.random() * 120),
      vy: 120 + Math.random() * 80,
      life: 0,
      maxLife: 1100 + Math.random() * 400,
      length: 80 + Math.random() * 60,
    };
    shootingStarsRef.current.push(star);
  }, []);

  // --- Handle a click/tap on the canvas — plant a new flower ---
  const handlePlant = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const clickX = clientX - rect.left;
      const clickY = clientY - rect.top;
      const w = rect.width;
      const h = rect.height;

      // Shared bouquet base — every stem originates here.
      const baseX = w / 2;
      const baseY = h * groundRatioRef.current;

      // Clamp the bloom tip into a believable bouquet fan band:
      //   x: CX ± 40% of width
      //   y: H*0.15 .. H*0.55  (so flowers end up in the upper bouquet zone,
      //      never down at the very bottom or off the top)
      const tipX = Math.max(
        w * 0.1,
        Math.min(w * 0.9, clickX),
      );
      const tipY = Math.max(
        h * 0.12,
        Math.min(h * 0.6, clickY),
      );

      const dx = tipX - baseX;
      const dy = tipY - baseY;
      const stemLength = Math.sqrt(dx * dx + dy * dy);
      const stemAngle = Math.atan2(dy, dx);

      // Natural bend: control point offset perpendicular to the stem direction.
      // Alternate bias direction so stems don't all curve the same way.
      const curveBias =
        (Math.random() < 0.5 ? -1 : 1) * stemLength * (0.08 + Math.random() * 0.12);

      // Leaves at fixed t-positions along the stem, alternating sides.
      const leafCount = 2 + Math.floor(Math.random() * 3); // 2..4 leaves
      const leafTPositions = [0.28, 0.5, 0.7, 0.85];
      const leaves = leafTPositions.slice(0, leafCount).map((t, i) => ({
        t,
        side: (i % 2 === 0 ? 1 : -1) as 1 | -1,
        size: 0.8 + Math.random() * 0.5,
      }));

      const screenScale = getScreenScale(Math.min(w, h));

      const species = randomSpecies();

      const flower: PlantedFlower = {
        id: nextFlowerIdRef.current++,
        species,
        baseX,
        baseY,
        tipX,
        tipY,
        stemAngle,
        stemLength,
        curveBias,
        scale: (0.85 + Math.random() * 0.4) * screenScale,
        rotation: (Math.random() - 0.5) * 0.35,
        plantedAt: performance.now(),
        stemGrowMs: 700 + Math.random() * 250, // 700–950ms (matches clip)
        bloomMs: 500 + Math.random() * 200, // 500–700ms
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.3 + Math.random() * 0.3, // 0.3..0.6 rad/sec
        hueShift: 0,
        tulipVariant: randomTulipVariant(),
        leaves,
      };

      // Update local ref immediately so the next frame renders it.
      flowersRef.current = [...flowersRef.current, flower];
      onPlant(flower);

      // Petal burst at the click location (cosmetic feedback).
      spawnPetalBurst(clickX, clickY);
      onPetalsBurst();
    },
    [onPlant, onPetalsBurst, spawnPetalBurst],
  );

  // --- Resize handler — also re-inits stars ---
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const wrap = wrapRef.current;
      if (!canvas || !wrap) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sizeRef.current = { w, h, dpr };
      initStars(w, h);
      initGrass(w, h);

      // Recreate the settled-flowers static layer at the new size. Any
      // previously baked flowers need to be re-baked at the new canvas size,
      // so we just clear the "already baked" set — the render loop will
      // re-bake them on the next frame.
      const settled = document.createElement('canvas');
      settled.width = canvas.width;
      settled.height = canvas.height;
      const sctx = settled.getContext('2d');
      if (sctx) sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      settledCanvasRef.current = settled;
      settledIdsRef.current = new Set();
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [initStars, initGrass]);

  // --- Main render loop ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(50, now - lastTime); // cap dt to avoid huge jumps
      lastTime = now;
      const { w, h } = sizeRef.current;
      if (w === 0 || h === 0) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const baseY = h * groundRatioRef.current;
      const screenScale = getScreenScale(Math.min(w, h));

      // 1) Background — wine-black radial gradient at bottom-center
      //    (matches the clip exactly — no purple/blue).
      const bgGrad = ctx.createRadialGradient(
        w / 2,
        h,
        0,
        w / 2,
        h,
        Math.max(w, h) * 1.1,
      );
      bgGrad.addColorStop(0, '#1a0205');
      bgGrad.addColorStop(0.35, '#0a0003');
      bgGrad.addColorStop(0.7, '#060002');
      bgGrad.addColorStop(1, '#000000');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 2) Stars (twinkling, above the bouquet zone)
      for (const star of starsRef.current) {
        const tw =
          0.5 + 0.5 * Math.sin(now * star.twinkleSpeed + star.twinklePhase);
        ctx.fillStyle = `rgba(255, 248, 235, ${star.baseAlpha * tw})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3) Shooting stars — spawn on a slow random timer (every ~8–15s)
      if (now - lastShootingStarRef.current > nextShootingStarDelayRef.current) {
        spawnShootingStar(w, h);
        lastShootingStarRef.current = now;
        nextShootingStarDelayRef.current = 8000 + Math.random() * 7000;
      }
      const survivingShooters: ShootingStar[] = [];
      for (const ss of shootingStarsRef.current) {
        ss.life += dt;
        if (ss.life > ss.maxLife) continue;
        ss.x += ss.vx * (dt / 1000);
        ss.y += ss.vy * (dt / 1000);
        const fade =
          ss.life > ss.maxLife - 300 ? (ss.maxLife - ss.life) / 300 : 1;
        // Trail line
        const tailX = ss.x - (ss.vx / Math.hypot(ss.vx, ss.vy)) * ss.length;
        const tailY = ss.y - (ss.vy / Math.hypot(ss.vx, ss.vy)) * ss.length;
        const grad = ctx.createLinearGradient(tailX, tailY, ss.x, ss.y);
        grad.addColorStop(0, 'rgba(255, 248, 235, 0)');
        grad.addColorStop(1, `rgba(255, 248, 235, ${0.85 * fade})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(ss.x, ss.y);
        ctx.stroke();
        // Bright head
        ctx.fillStyle = `rgba(255, 250, 240, ${fade})`;
        ctx.beginPath();
        ctx.arc(ss.x, ss.y, 1.6, 0, Math.PI * 2);
        ctx.fill();
        survivingShooters.push(ss);
      }
      shootingStarsRef.current = survivingShooters;

      // 4) Ground glow — soft warm halo around the bouquet base
      const baseGlow = ctx.createRadialGradient(
        w / 2,
        baseY,
        0,
        w / 2,
        baseY,
        w * 0.35,
      );
      baseGlow.addColorStop(0, 'rgba(255, 180, 140, 0.08)');
      baseGlow.addColorStop(0.5, 'rgba(120, 40, 30, 0.04)');
      baseGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = baseGlow;
      ctx.fillRect(0, baseY - h * 0.3, w, h * 0.4);

      // 4b) GRASS GROUND — composite the pre-baked layer (cheap) instead of
      //     redrawing every blade + gradient + blur from scratch every frame.
      if (grassLayerRef.current) {
        drawGrassLayer(ctx, grassLayerRef.current, w, h, now);
      }

      // 5) Floating ambient petals (drift down occasionally)
      if (
        now - lastPetalSpawnRef.current > 2200 &&
        petalsRef.current.length < 18
      ) {
        spawnFloatingPetal(w, h);
        lastPetalSpawnRef.current = now;
      }
      const survivingPetals: FloatingPetal[] = [];
      for (const p of petalsRef.current) {
        p.life += dt;
        if (p.life > p.maxLife || p.y > h + 20) continue;
        p.x += p.vx * (dt / 1000) + Math.sin(now * 0.001 + p.rotation) * 0.3;
        p.y += p.vy * (dt / 1000);
        p.rotation += p.rotationSpeed * (dt / 1000);
        const fade =
          p.life > p.maxLife - 1500 ? (p.maxLife - p.life) / 1500 : 1;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.alpha * fade;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        survivingPetals.push(p);
      }
      petalsRef.current = survivingPetals;

      // 6) Draw flowers. An "infinite garden" means the flower list only
      //    grows — redrawing every single flower's full gradient-heavy
      //    bloom every frame, forever, is what made things get laggier the
      //    longer the garden was open. Instead: once a flower has finished
      //    growing+blooming, bake it once into a static layer and just
      //    composite that layer (cheap) every frame. Only the most recent
      //    flowers (which are still mid-animation, or kept live for a nice
      //    continuous sway) pay the full per-frame draw cost.
      const allFlowers = flowersRef.current;
      const settledCanvas = settledCanvasRef.current;
      if (settledCanvas && allFlowers.length > LIVE_FLOWER_LIMIT) {
        const sctx = settledCanvas.getContext('2d');
        const cutoffIndex = allFlowers.length - LIVE_FLOWER_LIMIT;
        if (sctx) {
          for (let i = 0; i < cutoffIndex; i++) {
            const f = allFlowers[i];
            if (settledIdsRef.current.has(f.id)) continue;
            const finishedAt = f.plantedAt + f.stemGrowMs + f.bloomMs;
            if (now < finishedAt + 50) continue; // still mid-animation, wait
            // Bake at a fixed moment just after it finishes blooming, so the
            // sway/wobble freeze at a natural-looking angle.
            drawFlower(sctx, f, finishedAt + 400, screenScale);
            settledIdsRef.current.add(f.id);
          }
        }
      }
      if (settledCanvas) {
        ctx.drawImage(settledCanvas, 0, 0, w, h);
      }

      // Only fully animate flowers that haven't been baked yet (recent ones,
      // sorted by stem length so longer (back) stems draw first and shorter
      // (front) ones overlap on top — gives depth).
      const liveFlowers = allFlowers.filter((f) => !settledIdsRef.current.has(f.id));
      const sortedFlowers = [...liveFlowers].sort(
        (a, b) => b.stemLength - a.stemLength,
      );
      for (const flower of sortedFlowers) {
        drawFlower(ctx, flower, now, screenScale);
      }

      // 7) Petal bursts (the click explosion)
      const survivingBursts: PetalBurst[] = [];
      for (const burst of burstsRef.current) {
        burst.age += dt;
        if (burst.age > burst.maxAge) continue;
        const t = burst.age / burst.maxAge;
        const fade = 1 - t;
        for (const petal of burst.petals) {
          const dist = petal.speed * (burst.age / 1000);
          const px = burst.x + Math.cos(petal.angle) * dist;
          const py =
            burst.y +
            Math.sin(petal.angle) * dist +
            0.5 * 80 * (burst.age / 1000) ** 2;
          petal.rotation += petal.rotationSpeed * (dt / 1000);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(petal.rotation);
          ctx.globalAlpha = fade;
          ctx.fillStyle = petal.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, petal.size, petal.size * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        survivingBursts.push(burst);
      }
      burstsRef.current = survivingBursts;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [spawnFloatingPetal, spawnShootingStar]);

  return (
    <div
      ref={wrapRef}
      className="absolute inset-0 h-full w-full"
      style={{ touchAction: 'manipulation' }}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={{ cursor: interactive ? 'pointer' : 'default' }}
        onPointerDown={(e) => {
          if (!interactiveRef.current) return;
          e.preventDefault();
          handlePlant(e.clientX, e.clientY);
        }}
      />
    </div>
  );
}
