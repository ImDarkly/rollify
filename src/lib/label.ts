import { DiceConfig, DieType } from "./types";

export const generateTitle = (min: number, max: number, multiplier: number) =>
  `${min}-${max}${multiplier !== 1 ? `×${multiplier}` : ""}`;

/** True when the title was typed by the player rather than derived from the range. */
export const hasCustomTitle = ({ min, max, multiplier, title }: DiceConfig) =>
  title !== generateTitle(min, max, multiplier);

/** The multiplier already sits on the die as a chip, so derived names drop it. */
export const faceLabel = (config: DiceConfig) =>
  hasCustomTitle(config) ? config.title : `${config.min}–${config.max}`;

/** New dice are stored with value 0; only show 0 when the die can really roll it. */
export const isUnrolled = ({ value, config }: DieType) =>
  value === 0 && !(config.min <= 0 && config.max >= 0);

const plain = new Intl.NumberFormat("en", {
  maximumFractionDigits: 2,
  useGrouping: false,
});
const compact = new Intl.NumberFormat("en", { notation: "compact" });

export const formatValue = (value: number) =>
  (Math.abs(value) < 10000 ? plain : compact).format(value);
