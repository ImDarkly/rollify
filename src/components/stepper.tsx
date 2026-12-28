import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface StepperProps {
  label: string;
  value: number;
  floor?: number;
  parse: (raw: number) => number;
  /** Fires on every keystroke; may be mid-typing. */
  onChange: (value: number) => void;
  /** Fires when the value is final: a step, or leaving the field. */
  onCommit: (value: number) => void;
}

export default function Stepper({
  label,
  value,
  floor = -Infinity,
  parse,
  onChange,
  onCommit,
}: StepperProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const step = (by: number) => {
    setDraft(null);
    onCommit(parse(value + by));
  };

  return (
    <div className="stepper">
      <button
        type="button"
        className="stepper__arrow"
        aria-label={`${label} down`}
        disabled={value <= floor}
        onClick={() => step(-1)}
      >
        <ChevronLeft strokeWidth={3} />
      </button>
      <input
        type="number"
        step="any"
        aria-label={label}
        value={draft ?? value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setDraft(e.target.value);
          const typed = e.target.valueAsNumber;
          if (Number.isFinite(typed)) onChange(parse(typed));
        }}
        onBlur={() => {
          if (draft === null) return;
          setDraft(null);
          onCommit(value);
        }}
      />
      <button
        type="button"
        className="stepper__arrow"
        aria-label={`${label} up`}
        onClick={() => step(1)}
      >
        <ChevronRight strokeWidth={3} />
      </button>
    </div>
  );
}
