import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import useDiceStore from "@/zustand/diceStore";
import { rollDice } from "@/lib/dice";
import { CONTACT, staggerFor, THROW_SECONDS } from "@/lib/motion";

/** Die id -> seconds before it leaves the table. */
type Airborne = ReadonlyMap<number, number>;
const NONE: Airborne = new Map();

/**
 * Results are stored the moment Roll is pressed, in a single update so one
 * roll is one undo step. `airborne` only controls what the table shows.
 */
export default function useRoll() {
  const setDice = useDiceStore((s) => s.setDice);
  const reducedMotion = useReducedMotion();
  const [airborne, setAirborne] = useState<Airborne>(NONE);
  const [throwId, setThrowId] = useState(0);
  /** Bumps when the last die of a throw touches down. */
  const [finishId, setFinishId] = useState(0);
  const timers = useRef<number[]>([]);

  const settle = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setAirborne(NONE);
  }, []);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const roll = useCallback((): boolean => {
    const { dice } = useDiceStore.getState();
    const free = dice.filter((d) => !d.isLocked);
    if (free.length === 0) return false;

    settle();
    setDice(
      dice.map((d) => (d.isLocked ? d : { ...d, value: rollDice(d) })),
    );
    if (reducedMotion) return true;

    const step = staggerFor(free.length);
    setAirborne(new Map(free.map((d, i) => [d.id, i * step])));
    setThrowId((n) => n + 1);
    timers.current = free.map((d, i) =>
      window.setTimeout(
        () => {
          setAirborne((current) => {
            const next = new Map(current);
            next.delete(d.id);
            return next;
          });
          if (i === free.length - 1) setFinishId((n) => n + 1);
        },
        (i * step + THROW_SECONDS * CONTACT) * 1000,
      ),
    );
    return true;
  }, [reducedMotion, setDice, settle]);

  return { roll, settle, airborne, throwId, finishId };
}
