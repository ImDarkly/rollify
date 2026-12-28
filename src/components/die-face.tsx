import { CSSProperties, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { Lock } from "lucide-react";
import { formatValue } from "@/lib/label";
import { CONTACT, EASE, SNAP, THROW_SECONDS } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface DieFaceProps {
  text: string;
  label: string;
  min: number;
  max: number;
  multiplier: number;
  /** null renders an unstained ivory die (one that isn't on the table yet). */
  hue: number | null;
  locked?: boolean;
  selected?: boolean;
  /** Seconds before take-off, or undefined while the die is at rest. */
  tumbleDelay?: number;
  throwId?: number;
  /** Set when the die arrives by falling: seconds until it hits the felt. */
  thudDelay?: number;
}

const between = (low: number, high: number) =>
  low + Math.random() * (high - low);
const eitherWay = () => (Math.random() < 0.5 ? -1 : 1);

/* crouch, apex, contact, small hop, rest */
const TIMES = [0, 0.12, 0.42, CONTACT, 0.86, 1];
const EASES = [EASE.settle, EASE.rise, EASE.fall, EASE.rise, EASE.fall];

export default function DieFace({
  text,
  label,
  min,
  max,
  multiplier,
  hue,
  locked = false,
  selected = false,
  tumbleDelay,
  throwId = 0,
  thudDelay,
}: DieFaceProps) {
  const body = useAnimationControls();
  const shadow = useAnimationControls();
  const puff = useAnimationControls();
  const [scramble, setScramble] = useState<string | null>(null);
  // Both classes go once their animation has played: reordering re-inserts some
  // of the dice in the page, which would replay any CSS animation left on them.
  const [arrival, setArrival] = useState(thudDelay);
  const [popping, setPopping] = useState(false);
  const tumbling = tumbleDelay !== undefined;

  // Read at take-off only; the throw outlives `tumbling`, which ends on contact.
  const start = useRef({ tumbleDelay, locked });
  start.current = { tumbleDelay, locked };
  const seenThrow = useRef(throwId);
  const hasBeenThrown = useRef(false);
  if (tumbling) hasBeenThrown.current = true;

  useEffect(() => {
    if (seenThrow.current === throwId) return;
    seenThrow.current = throwId;
    const { tumbleDelay: delay, locked: held } = start.current;

    if (delay === undefined) {
      // The table jolts as the others land, and a clamped die rattles.
      if (held)
        void body.start({
          rotate: [0, 1.8, -1.6, 0.9, 0],
          transition: { duration: 0.26, delay: THROW_SECONDS * CONTACT },
        });
      return;
    }

    const turn = eitherWay();
    const drift = between(6, 18) * eitherWay();
    const height = between(62, 92);
    const timing = {
      duration: THROW_SECONDS,
      delay,
      times: TIMES,
      ease: EASES,
    };
    void body.start({
      y: ["0%", "5%", `-${height}%`, "0%", `-${height * 0.17}%`, "0%"],
      x: ["0%", "0%", `${drift}%`, `${drift * 0.35}%`, `${drift * 0.12}%`, "0%"],
      rotate: [0, -8 * turn, 200 * turn, 352 * turn, 364 * turn, 360 * turn],
      rotateX: [0, 0, between(12, 26) * eitherWay(), 0, 0, 0],
      rotateY: [0, 0, between(12, 26) * eitherWay(), 0, 0, 0],
      scaleX: [1, 1.09, 1.08, 1.13, 0.98, 1],
      scaleY: [1, 0.88, 1.18, 0.84, 1.04, 1],
      transition: timing,
    });
    void shadow.start({
      x: ["0%", "0%", `${drift}%`, `${drift * 0.35}%`, `${drift * 0.12}%`, "0%"],
      scale: [1, 1.04, 0.66, 1.1, 0.94, 1],
      opacity: [1, 1, 0.42, 1, 0.8, 1],
      transition: timing,
    });
    void puff.start({
      scale: [0.8, 0.9, 1.5],
      opacity: [0, 0.75, 0],
      transition: {
        duration: 0.36,
        delay: delay + THROW_SECONDS * CONTACT,
        times: [0, 0.08, 1],
        ease: EASE.settle,
      },
    });
  }, [throwId, body, shadow, puff]);

  useEffect(() => {
    if (!tumbling) return;
    const flicker = window.setInterval(
      () =>
        setScramble(
          formatValue(Math.floor(Math.random() * (max - min + 1)) + min),
        ),
      65,
    );
    return () => {
      window.clearInterval(flicker);
      setScramble(null);
      setPopping(true);
    };
  }, [tumbling, min, max]);

  const shown = scramble ?? text;

  return (
    <span
      className={cn(
        "die",
        hue === null && "die--ivory",
        locked && "die--locked",
        selected && "die--selected",
        arrival !== undefined && "die--arriving",
      )}
      style={
        {
          ...(hue !== null && { "--hue": hue }),
          ...(arrival !== undefined && { "--thud": `${arrival}s` }),
        } as CSSProperties
      }
    >
      <motion.span className="die__shadow" animate={shadow} />
      <motion.span
        className="die__puff"
        initial={{ opacity: 0 }}
        animate={puff}
      />
      <motion.span
        className="die__body"
        style={{ transformPerspective: 420 }}
        animate={body}
        onAnimationEnd={({ animationName }) => {
          if (animationName === "thud") setArrival(undefined);
          if (animationName === "pop") setPopping(false);
        }}
      >
        <span
          // A fresh element on contact plays the pop as the result shows.
          key={tumbling ? "rolling" : "resting"}
          className={cn(
            "die__value",
            !tumbling && popping && "die__value--pop",
          )}
          style={{ "--len": Math.max(2, shown.length) } as CSSProperties}
        >
          {shown}
        </span>
        <span className="die__label">{label}</span>
      </motion.span>

      <AnimatePresence initial={false}>
        {multiplier !== 1 && !tumbling && (
          <motion.span
            key="chip"
            className="chip"
            initial={{ y: -34, scale: 1.5, rotate: -170, opacity: 0 }}
            animate={{ y: 0, scale: 1, rotate: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0, scale: 0.7, transition: { duration: 0.1 } }}
            transition={{ ...SNAP, delay: hasBeenThrown.current ? 0.13 : 0 }}
          >
            <span className="chip__text">×{formatValue(multiplier)}</span>
          </motion.span>
        )}
        {locked && (
          <motion.span
            key="clamp"
            className="clamp"
            initial={{ scale: 1.45, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.35, opacity: 0, transition: { duration: 0.14 } }}
            transition={SNAP}
          >
            <i /><i /><i /><i />
            <motion.span
              className="clamp__lock"
              initial={{ y: 12, rotate: 24 }}
              animate={{ y: 0, rotate: 0 }}
              transition={{ ...SNAP, delay: 0.07 }}
            >
              <Lock strokeWidth={3} />
            </motion.span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
