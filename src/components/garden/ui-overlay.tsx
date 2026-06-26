'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, Music, Music2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface UiOverlayProps {
  flowerCount: number;
  hasPlanted: boolean;
  onReset: () => void;
  musicOn: boolean;
  onToggleMusic: () => void;
}

/**
 * Custom outlined heart SVG — elegant line-art matching the serif title.
 * Replaces the generic ✨ sparkle/AI icon. Soft cream/white tone.
 */
function HeartIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20.5C12 20.5 3.5 15.5 3.5 9.2C3.5 6.3 5.8 4.5 8.2 4.5C9.9 4.5 11.2 5.5 12 6.8C12.8 5.5 14.1 4.5 15.8 4.5C18.2 4.5 20.5 6.3 20.5 9.2C20.5 15.5 12 20.5 12 20.5Z" />
    </svg>
  );
}

/** Small tulip SVG for the flower counter badge */
function TulipBadge({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2C9.5 2 7.5 4 7.5 6.5C7.5 8.5 9 10 12 10.5C15 10 16.5 8.5 16.5 6.5C16.5 4 14.5 2 12 2Z" />
      <path d="M11 9.5C9.5 9.2 8.5 8 8.5 6.5C8.5 5.2 9.2 4.2 10.2 3.8C9.6 5 9.5 7 11 9.5Z" opacity="0.7" />
      <path d="M13 9.5C14.5 9.2 15.5 8 15.5 6.5C15.5 5.2 14.8 4.2 13.8 3.8C14.4 5 14.5 7 13 9.5Z" opacity="0.7" />
      <path d="M11.5 10L12 22L12.5 10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      <path d="M12 17C12 17 9 16 7.5 17.5C9 18 12 18.5 12 18.5M12 17C12 17 15 16 16.5 17.5C15 18 12 18.5 12 18.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.8" />
    </svg>
  );
}

export default function UiOverlay({
  flowerCount,
  hasPlanted,
  onReset,
  musicOn,
  onToggleMusic,
}: UiOverlayProps) {
  // Fade the initial hint after first plant
  const [hintVisible, setHintVisible] = useState(true);
  useEffect(() => {
    if (hasPlanted) {
      const t = setTimeout(() => setHintVisible(false), 600);
      return () => clearTimeout(t);
    }
  }, [hasPlanted]);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none">
      {/* Top bar — title + counter. Uses safe-area insets so nothing gets
          clipped on notch/home-bar devices. */}
      <header
        className="absolute inset-x-0 top-0 flex items-start justify-between gap-2"
        style={{
          paddingTop: 'max(1rem, env(safe-area-inset-top))',
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
          paddingBottom: '1rem',
        }}
      >
        <div className="pointer-events-auto min-w-0 flex-1">
          <motion.h1
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, delay: 0.2 }}
            className="font-serif font-medium tracking-wide text-rose-50/90 drop-shadow-[0_0_18px_rgba(255,160,140,0.4)]"
            style={{
              fontSize: 'clamp(1.05rem, 4.5vw, 1.5rem)',
              lineHeight: 1.2,
            }}
          >
            An Infinite Garden for Karu
            <span className="ml-1.5 inline-block">💐</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.2, delay: 1.0 }}
            className="mt-1 italic text-rose-100/55"
            style={{ fontSize: 'clamp(0.7rem, 2.8vw, 0.875rem)' }}
          >
            a garden of tulips, just for you
          </motion.p>
        </div>

        {/* Flower counter badge — safe-area aware, min 44px touch target */}
        <div className="pointer-events-auto flex shrink-0 items-center">
          <div
            className="flex items-center gap-1.5 rounded-full border border-rose-200/15 bg-black/30 backdrop-blur-md"
            style={{
              paddingLeft: '0.6rem',
              paddingRight: '0.7rem',
              paddingTop: '0.4rem',
              paddingBottom: '0.4rem',
              minHeight: '32px',
            }}
          >
            <TulipBadge className="h-3.5 w-3.5 text-rose-300" />
            <span
              className="font-mono tabular-nums text-rose-50"
              style={{ fontSize: 'clamp(0.75rem, 3vw, 0.875rem)' }}
            >
              {flowerCount}
            </span>
          </div>
        </div>
      </header>

      {/* Center hint — "Click anywhere to plant a flower..." */}
      <AnimatePresence>
        {hintVisible && (
          <motion.div
            key="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.6 }}
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center"
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-flex flex-col items-center gap-2"
            >
              <HeartIcon className="h-5 w-5 text-rose-200/70 sm:h-6 sm:w-6" />
              <p
                className="font-serif italic text-rose-100/80 drop-shadow-[0_0_12px_rgba(255,180,220,0.4)]"
                style={{ fontSize: 'clamp(0.95rem, 4vw, 1.25rem)' }}
              >
                Click anywhere to plant a flower...
              </p>
              <p
                className="uppercase tracking-[0.3em] text-rose-200/40"
                style={{ fontSize: 'clamp(0.6rem, 2.2vw, 0.7rem)' }}
              >
                for Karu
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom control bar — sticky footer with safe-area-aware padding */}
      <footer
        className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2"
        style={{
          paddingTop: '0.6rem',
          paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          paddingBottom: 'max(0.6rem, env(safe-area-inset-bottom))',
        }}
      >
        <div className="pointer-events-auto flex items-center gap-1.5">
          <Button
            size="sm"
            variant="ghost"
            onClick={onToggleMusic}
            className="gap-1.5 rounded-full border border-rose-200/15 bg-black/30 text-rose-100/80 backdrop-blur-md hover:bg-rose-100/10 hover:text-rose-50"
            aria-label={musicOn ? 'Turn music off' : 'Turn music on'}
            style={{ minHeight: '40px', minWidth: '40px' }}
          >
            {musicOn ? (
              <Music2 className="h-4 w-4" />
            ) : (
              <Music className="h-4 w-4" />
            )}
            <span
              className="hidden sm:inline"
              style={{ fontSize: 'clamp(0.7rem, 2.5vw, 0.8rem)' }}
            >
              {musicOn ? 'Music on' : 'Music off'}
            </span>
          </Button>
        </div>

        <div className="pointer-events-auto">
          <AnimatePresence>
            {hasPlanted && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
              >
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={onReset}
                  className="gap-1.5 rounded-full border border-rose-200/15 bg-black/30 text-rose-100/70 backdrop-blur-md hover:bg-rose-100/10 hover:text-rose-50"
                  style={{ minHeight: '40px', minWidth: '40px' }}
                >
                  <RotateCcw className="h-4 w-4" />
                  <span
                    className="hidden sm:inline"
                    style={{ fontSize: 'clamp(0.7rem, 2.5vw, 0.8rem)' }}
                  >
                    start over
                  </span>
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </footer>
    </div>
  );
}
