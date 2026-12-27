import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import {
  DND_DROP_MS,
  JOLT_FRAMES,
  JOLT_MS,
  JOLT_STEP_MS,
  SEAT_GLIDE,
} from "@/lib/motion";

const SEATS = "[data-die]";

/**
 * dnd-kit drops its sorting transforms the moment a drag ends, so after a quick
 * flick the other dice would snap into place. Remember where each one was on
 * screen, then let it glide from there to its new seat. When the held die lands,
 * every die that changed seat takes the knock, whichever way it was dragged.
 */
export default function useGlide() {
  const reducedMotion = useReducedMotion();
  const table = useRef<HTMLDivElement>(null);
  const from = useRef<Map<string, { rect: DOMRect; place: number }>>(new Map());
  const held = useRef("");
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
      held.current = heldId;
      from.current = new Map(
        seats().map((seat, place) => [
          seat.dataset.die!,
          { rect: seat.getBoundingClientRect(), place },
        ]),
      );
      setGlideId((n) => n + 1);
    },
    [reducedMotion],
  );

  useLayoutEffect(() => {
    if (glideId === 0) return;
    const now = seats();
    const landing = now.findIndex((seat) => seat.dataset.die === held.current);
    now.forEach((seat, place) => {
      // The overlay brings the held die home, and it thuds on its own.
      if (seat.dataset.die === held.current) return;
      const before = from.current.get(seat.dataset.die!);
      if (!before) return;

      if (before.place !== place) {
        const jolt = seat.firstElementChild?.animate(JOLT_FRAMES, {
          duration: JOLT_MS,
          delay: DND_DROP_MS + Math.abs(place - landing) * JOLT_STEP_MS,
          easing: "ease-out",
        });
        if (jolt) running.current.push(jolt);
      }

      const after = seat.getBoundingClientRect();
      const x = before.rect.left - after.left;
      const y = before.rect.top - after.top;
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
