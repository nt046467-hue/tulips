// Milestone messages revealed as Karu's garden grows.
// Each entry: at N flowers planted, show this message.

export interface Milestone {
  count: number;
  title: string;
  message: string;
  emoji: string;
}

export const MILESTONES: Milestone[] = [
  {
    count: 1,
    title: 'The First Bloom',
    message: 'One small flower, just for you, Karu. Every garden starts with a single seed of love.',
    emoji: '🌱',
  },
  {
    count: 3,
    title: 'A Little Bunch',
    message: 'Three blooms already — like the three words I keep wanting to say to you.',
    emoji: '🌷',
  },
  {
    count: 5,
    title: 'Five Reasons',
    message: 'Five little reasons to smile, Karu. I could find a thousand more if you let me.',
    emoji: '🌸',
  },
  {
    count: 8,
    title: 'Almost a Bouquet',
    message: 'Eight petals of love for you. The garden is starting to look like you — soft, bright, and beautiful.',
    emoji: '🌹',
  },
  {
    count: 12,
    title: 'A Dozen, Just Like Roses',
    message: 'A dozen flowers for a dozen reasons I adore you, Karu. And we are only getting started.',
    emoji: '💐',
  },
  {
    count: 18,
    title: 'Growing Like Us',
    message: 'Your garden is growing, Karu — a little like the way my heart grows every time I think of you.',
    emoji: '🌻',
  },
  {
    count: 25,
    title: 'A Quarter of Forever',
    message: 'Twenty-five flowers, twenty-five small promises. I will keep planting them for as long as you let me.',
    emoji: '✨',
  },
  {
    count: 35,
    title: 'A Whole Meadow',
    message: 'You have bloomed a whole meadow, my love. This is what your smile does to every room you walk into.',
    emoji: '🌼',
  },
  {
    count: 50,
    title: 'Half a Hundred',
    message: 'Fifty flowers, Karu. If love could be measured in petals, I would still run out of numbers before I run out of love for you.',
    emoji: '💖',
  },
  {
    count: 75,
    title: 'An Endless Field',
    message: 'Seventy-five blooms and counting. Somewhere between the first and the seventy-fifth, you became my favourite thing to come home to.',
    emoji: '🌷',
  },
  {
    count: 100,
    title: 'A Hundred Hearts',
    message: 'A hundred flowers, Karu. A hundred silent little hearts beating your name. Thank you for being mine.',
    emoji: '💐',
  },
];

/**
 * Returns the highest milestone whose count is <= currentCount, or null.
 */
export function milestoneForCount(count: number): Milestone | null {
  let result: Milestone | null = null;
  for (const m of MILESTONES) {
    if (count >= m.count) result = m;
    else break;
  }
  return result;
}

/**
 * Returns the next milestone to look forward to, or null if all reached.
 */
export function nextMilestone(count: number): Milestone | null {
  for (const m of MILESTONES) {
    if (count < m.count) return m;
  }
  return null;
}

/**
 * All milestones that have been newly reached since `prevCount`.
 */
export function newlyReachedMilestones(
  prevCount: number,
  newCount: number,
): Milestone[] {
  return MILESTONES.filter(
    (m) => m.count > prevCount && m.count <= newCount,
  );
}
