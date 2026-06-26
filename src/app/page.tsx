'use client';

import { useCallback, useState } from 'react';
import FlowerCanvas from '@/components/garden/flower-canvas';
import UiOverlay from '@/components/garden/ui-overlay';
import AmbientMusic from '@/components/garden/ambient-music';
import { type PlantedFlower } from '@/lib/garden/flower-types';

export default function Home() {
  const [flowers, setFlowers] = useState<PlantedFlower[]>([]);
  const [hasPlanted, setHasPlanted] = useState(false);
  const [musicOn, setMusicOn] = useState(false);

  const handlePlant = useCallback((flower: PlantedFlower) => {
    setFlowers((prev) => [...prev, flower]);
    setHasPlanted(true);
  }, []);

  const handleReset = useCallback(() => {
    setFlowers([]);
    setHasPlanted(false);
  }, []);

  const handleToggleMusic = useCallback(() => {
    setMusicOn((v) => !v);
  }, []);

  // The shared bouquet BASE sits at 92% of viewport height — stems converge
  // here and fan upward. Grass grows up from this line, framing the bouquet.
  const groundRatio = 0.92;

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-black text-rose-50">
      {/* The canvas fills the entire viewport */}
      <FlowerCanvas
        flowers={flowers}
        onPlant={handlePlant}
        onPetalsBurst={() => {
          /* optional hook for haptic feedback, etc. */
        }}
        groundRatio={groundRatio}
        interactive
      />

      {/* Soft top gradient overlay for legibility of the title */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-32 bg-gradient-to-b from-black/40 to-transparent" />

      <UiOverlay
        flowerCount={flowers.length}
        hasPlanted={hasPlanted}
        onReset={handleReset}
        musicOn={musicOn}
        onToggleMusic={handleToggleMusic}
      />

      {/* Procedurally generated ambient music (silent when musicOn is false) */}
      <AmbientMusic active={musicOn} />
    </main>
  );
}
