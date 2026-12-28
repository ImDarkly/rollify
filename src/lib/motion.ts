/**
 * One motion language for the whole table: heavy resin dice, brisk hands.
 * Things fall with gravity, squash on contact and settle; nothing drifts in.
 */
type Bezier = [number, number, number, number];

export const EASE: Record<"rise" | "fall" | "settle", Bezier> = {
  /** leaving the hand, slowing against gravity */
  rise: [0.16, 0.84, 0.44, 1],
  /** falling, or being swept off the table */
  fall: [0.55, 0, 0.9, 0.55],
  settle: [0.33, 1, 0.68, 1],
};

/** Brass and chips snap into place with a little bounce. */
export const SNAP = { type: "spring", stiffness: 520, damping: 20 } as const;
/** Dice sliding across felt to a new seat. */
export const GLIDE = { type: "spring", stiffness: 230, damping: 23 } as const;
/** The same slide, for seats moved by drag and drop. */
export const SEAT_GLIDE = {
  duration: 300,
  easing: "cubic-bezier(0.34, 1.3, 0.64, 1)",
};

export const THROW_SECONDS = 0.78;
/** Point in the throw where the die first hits the felt and its value is known. */
export const CONTACT = 0.72;
export const DROP_SECONDS = 0.2;
export const DND_DROP_MS = 200;

const STAGGER_SECONDS = 0.07;
const MAX_SPREAD_SECONDS = 0.5;

/** The knock felt by every die that changed seat, spreading from the drop. */
export const JOLT_FRAMES: Keyframe[] = [
  { transform: "none" },
  { transform: "translateY(4%) scale(1.09, 0.88)", offset: 0.24 },
  { transform: "translateY(-4%) scale(0.98, 1.04)", offset: 0.6 },
  { transform: "none" },
];
export const JOLT_MS = 300;
export const JOLT_STEP_MS = 35;

/** Seconds between dice, shrinking so a big handful never drags. */
export const staggerFor = (count: number) =>
  Math.min(STAGGER_SECONDS, MAX_SPREAD_SECONDS / Math.max(1, count));
