import { CSSProperties, useEffect } from "react";
import MotionNumber from "motion-number";
import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { formatValue } from "@/lib/label";

interface TotalProps {
  value: number;
  /** Bumps when a throw is complete: the one big moment of a roll. */
  finishId: number;
}

export default function Total({ value, finishId }: TotalProps) {
  const reducedMotion = useReducedMotion();
  const plaque = useAnimationControls();
  const text = formatValue(value);
  const isPlain = Math.abs(value) < 10000;

  useEffect(() => {
    if (finishId === 0) return;
    void plaque.start({
      scale: [1, 0.95, 1.13, 0.98, 1],
      transition: { duration: 0.5, times: [0, 0.16, 0.46, 0.76, 1] },
    });
  }, [finishId, plaque]);

  return (
    <motion.div
      className="total"
      animate={plaque}
      style={{ "--len": Math.max(3, text.length) } as CSSProperties}
      role="img"
      aria-label={`Total ${text}`}
    >
      {finishId > 0 && <span key={finishId} className="total__sheen" />}
      {reducedMotion ? (
        text
      ) : (
        <MotionNumber
          value={value}
          locales="en"
          format={{
            notation: isPlain ? "standard" : "compact",
            useGrouping: false,
            maximumFractionDigits: isPlain ? 2 : 1,
          }}
          transition={{
            layout: { type: "spring", duration: 0.3, bounce: 0 },
            y: { type: "spring", duration: 0.5, bounce: 0.25 },
            opacity: { duration: 0.2 },
          }}
        />
      )}
    </motion.div>
  );
}
