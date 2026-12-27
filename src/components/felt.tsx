import { useEffect, useRef, useState } from "react";
import {
  Announcements,
  closestCenter,
  DndContext,
  DragEndEvent,
  DragMoveEvent,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  UniqueIdentifier,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { Plus } from "lucide-react";
import useDiceStore from "@/zustand/diceStore";
import useGlide from "@/hooks/useGlide";
import DieFace from "./die-face";
import SortableDie from "./sortable-die";
import { faceLabel, formatValue, isUnrolled } from "@/lib/label";
import {
  DND_DROP_MS,
  DROP_SECONDS,
  EASE,
  GLIDE,
  staggerFor,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

const REST_TILT = -5;
const MAX_SWING = 20;

interface FeltProps {
  selectedId: number | null;
  airborne: ReadonlyMap<number, number>;
  throwId: number;
  /** Bumps on undo and redo, so dice glide to where they were. */
  jumpId: number;
  onSelect: (id: number | null) => void;
  onAdd: () => void;
}

export default function Felt({
  selectedId,
  airborne,
  throwId,
  jumpId,
  onSelect,
  onAdd,
}: FeltProps) {
  const dice = useDiceStore((s) => s.dice);
  const setDice = useDiceStore((s) => s.setDice);
  const reducedMotion = useReducedMotion();
  const [liftedId, setLiftedId] = useState<UniqueIdentifier | null>(null);
  const lifted = dice.find((d) => d.id === liftedId);

  const { table, halt, release } = useGlide();
  const lamp = useAnimationControls();
  const tilt = useSpring(REST_TILT, { stiffness: 260, damping: 14 });
  const lastX = useRef(0);
  const tiltRest = useRef(0);

  // Dice are dealt in one after another on load, then dropped singly.
  const [opening, setOpening] = useState(true);
  useEffect(() => setOpening(false), []);

  useEffect(() => {
    if (throwId === 0) return;
    void lamp.start({
      x: ["0%", "-5%", "3.5%", "-1.8%", "0%"],
      scale: [1, 1.1, 1.03, 1.01, 1],
      transition: { duration: 1.9, ease: "easeInOut" },
    });
  }, [throwId, lamp]);

  // A die held by its edge swings against the hand that moves it.
  const swing = ({ delta }: DragMoveEvent) => {
    const speed = delta.x - lastX.current;
    lastX.current = delta.x;
    tilt.set(
      REST_TILT + Math.max(-MAX_SWING, Math.min(MAX_SWING, speed * 1.6)),
    );
    window.clearTimeout(tiltRest.current);
    tiltRest.current = window.setTimeout(() => tilt.set(REST_TILT), 70);
  };

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // A short hold lifts the die; a swipe still scrolls the table.
    useSensor(TouchSensor, {
      activationConstraint: { delay: 160, tolerance: 8 },
    }),
    // Enter selects a die, so only Space picks up and drops.
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] },
    }),
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    release(String(active.id));
    setLiftedId(null);
    if (!over || active.id === over.id) return;
    const from = dice.findIndex((d) => d.id === active.id);
    const to = dice.findIndex((d) => d.id === over.id);
    if (from !== -1 && to !== -1) setDice(arrayMove(dice, from, to));
  };

  const titleOf = (id: UniqueIdentifier) =>
    dice.find((d) => d.id === id)?.config.title ?? "";
  const placeOf = (id: UniqueIdentifier) =>
    dice.findIndex((d) => d.id === id) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Lifted ${titleOf(active.id)}`,
    onDragOver: ({ over }) =>
      over ? `Place ${placeOf(over.id)} of ${dice.length}` : undefined,
    onDragEnd: ({ active }) => `Dropped ${titleOf(active.id)}`,
    onDragCancel: ({ active }) => `${titleOf(active.id)} returned`,
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "Press Enter for options, or Space to lift, arrow keys to move and Space to drop.",
        },
      }}
      onDragStart={({ active }) => {
        onSelect(null);
        setLiftedId(active.id);
        halt();
        lastX.current = 0;
        tilt.jump(0);
        tilt.set(REST_TILT);
      }}
      onDragMove={reducedMotion ? undefined : swing}
      onDragEnd={handleDragEnd}
      onDragCancel={({ active }) => {
        release(String(active.id));
        setLiftedId(null);
      }}
    >
      <main
        className={cn("felt", dice.length > 9 && "felt--busy")}
        onClick={() => onSelect(null)}
      >
        <div className="felt__lamp" aria-hidden="true">
          <motion.div className="felt__swing" animate={lamp}>
            <i />
          </motion.div>
        </div>
        <div className="felt__line" />
        <motion.div className="felt__scroll" layoutScroll>
          <div className="felt__dice" ref={table}>
            {dice.length === 0 && (
              <button
                type="button"
                className="seat drop-slot drop-slot--empty"
                aria-label="Add a die"
                onClick={(e) => {
                  e.stopPropagation();
                  onAdd();
                }}
              >
                <Plus />
              </button>
            )}
            <SortableContext
              items={dice.map((d) => d.id)}
              strategy={rectSortingStrategy}
            >
              <AnimatePresence mode="popLayout">
                {dice.map((die, index) => {
                  const dealDelay =
                    opening && !reducedMotion
                      ? index * staggerFor(dice.length)
                      : 0;
                  return (
                    <motion.div
                      key={die.id}
                      layout
                      layoutDependency={`${dice.length}:${jumpId}`}
                      initial={{ y: -110, scale: 1.25, rotate: -14, opacity: 0 }}
                      animate={{ y: 0, scale: 1, rotate: 0, opacity: 1 }}
                      exit={{
                        x: 90,
                        y: 26,
                        rotate: 70,
                        opacity: 0,
                        transition: { duration: 0.24, ease: EASE.fall },
                      }}
                      transition={{
                        duration: DROP_SECONDS,
                        ease: EASE.fall,
                        delay: dealDelay,
                        opacity: { duration: 0.08, delay: dealDelay },
                        layout: GLIDE,
                      }}
                    >
                      <SortableDie
                        die={die}
                        selected={die.id === selectedId}
                        tumbleDelay={airborne.get(die.id)}
                        throwId={throwId}
                        dealDelay={dealDelay}
                        onSelect={onSelect}
                      />
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </SortableContext>
          </div>
        </motion.div>

        <DragOverlay
          dropAnimation={
            reducedMotion
              ? null
              : { duration: DND_DROP_MS, easing: "cubic-bezier(.55,0,.9,.55)" }
          }
        >
          {lifted && (
            <motion.div className="lifted" style={{ rotate: tilt }}>
              <DieFace
                text={isUnrolled(lifted) ? "?" : formatValue(lifted.value)}
                label={faceLabel(lifted.config)}
                min={lifted.config.min}
                max={lifted.config.max}
                multiplier={lifted.config.multiplier}
                hue={lifted.hue}
                locked={lifted.isLocked}
              />
            </motion.div>
          )}
        </DragOverlay>
      </main>
    </DndContext>
  );
}
