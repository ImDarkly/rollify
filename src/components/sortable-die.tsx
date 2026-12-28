import { KeyboardEvent, useEffect, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import DieFace from "./die-face";
import { DieType } from "@/lib/types";
import { faceLabel, formatValue, isUnrolled } from "@/lib/label";
import { DND_DROP_MS, DROP_SECONDS } from "@/lib/motion";

interface SortableDieProps {
  die: DieType;
  selected: boolean;
  tumbleDelay?: number;
  throwId: number;
  /** Seconds before this die is dealt onto the table. */
  dealDelay: number;
  onSelect: (id: number) => void;
}

export default function SortableDie({
  die,
  selected,
  tumbleDelay,
  throwId,
  dealDelay,
  onSelect,
}: SortableDieProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: die.id,
    // useGlide moves the dice once a drag is over.
    animateLayoutChanges: () => false,
    transition: { duration: 260, easing: "cubic-bezier(0.34, 1.4, 0.64, 1)" },
  });

  // The face remounts when a drag ends, so it lands from the hand, not the deal.
  const [landsIn, setLandsIn] = useState(dealDelay + DROP_SECONDS);
  useEffect(() => {
    if (isDragging) setLandsIn(DND_DROP_MS / 1000);
  }, [isDragging]);

  const { min, max, multiplier, title } = die.config;
  const text = isUnrolled(die) ? "?" : formatValue(die.value);

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !isDragging) {
      e.preventDefault();
      onSelect(die.id);
      return;
    }
    listeners?.onKeyDown?.(e);
  };

  return (
    <div
      ref={setNodeRef}
      data-die={die.id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className="seat"
      {...attributes}
      {...listeners}
      aria-pressed={selected}
      aria-label={`${title}, ${isUnrolled(die) ? "not rolled" : text}${die.isLocked ? ", locked" : ""}`}
      onKeyDown={handleKeyDown}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(die.id);
      }}
    >
      {isDragging ? (
        <span className="drop-slot" />
      ) : (
        <DieFace
          text={text}
          label={faceLabel(die.config)}
          min={min}
          max={max}
          multiplier={multiplier}
          hue={die.hue}
          locked={die.isLocked}
          selected={selected}
          tumbleDelay={tumbleDelay}
          throwId={throwId}
          thudDelay={landsIn}
        />
      )}
    </div>
  );
}
