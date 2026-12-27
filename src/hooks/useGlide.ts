import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { SEAT_GLIDE } from "@/lib/motion";

const SEATS = "[data-die]";

/**
 * dnd-kit drops its sorting transforms the moment a drag ends, so after a quick
 * flick the other dice would snap into place. Remember where each one was on
 * screen, then let it glide from there to its new seat.
 */
export default function useGlide() {
  const reducedMotion = useReducedMotion();
  const table = useRef<HTMLDivElement>(null);
  const from = useRef<Map<string, DOMRect>>(new Map());
  const running = useRef<Animation[]>([]);
  const [glideId, setGlideId] = useState(0);

  const seats = () =>
    Array.from(table.current?.querySelectorAll<HTMLElement>(SEATS) ?? []);

  /** Call as a drag starts, so seats are measured where they really are. */
  const halt = useCallback(() => {
    running.current.forEach((animation) => animation.cancel());
    running.current = [];
  }, []);

  /** Call as a drag ends, before the new order is applied. */
  const release = useCallback(
    (heldId: string) => {
      if (reducedMotion) return;
      from.current = new Map(
        seats()
          // The held die is brought home by the drag overlay.
          .filter((seat) => seat.dataset.die !== heldId)
          .map((seat) => [seat.dataset.die!, seat.getBoundingClientRect()]),
      );
      setGlideId((n) => n + 1);
    },
    [reducedMotion],
  );

  useLayoutEffect(() => {
    if (glideId === 0) return;
    seats().forEach((seat) => {
      const before = from.current.get(seat.dataset.die!);
      if (!before) return;
      const after = seat.getBoundingClientRect();
      const x = before.left - after.left;
      const y = before.top - after.top;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
      running.current.push(
        // `translate` stacks with the transforms dnd-kit and framer-motion own.
        seat.animate(
          [{ translate: `${x}px ${y}px` }, { translate: "0px 0px" }],
          SEAT_GLIDE,
        ),
      );
    });
    from.current = new Map();
  }, [glideId]);

  return { table, halt, release };
}
