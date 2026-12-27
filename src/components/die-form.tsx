import { FormEvent, ReactNode, useState } from "react";
import * as Slider from "@radix-ui/react-slider";
import { Check, Plus } from "lucide-react";
import DieFace from "./die-face";
import Stepper from "./stepper";
import { DiceConfig, DieType } from "@/lib/types";
import { faceLabel, generateTitle, hasCustomTitle } from "@/lib/label";

interface DieFormProps {
  /** Omit to make a new die. */
  die?: DieType;
  tools?: ReactNode;
  onSubmit: (config: DiceConfig) => void;
}

const LIMIT = 999_999;
const clamp = (n: number) => Math.min(LIMIT, Math.max(-LIMIT, n));
const parseBound = (n: number) => Math.trunc(clamp(n));
const parseMultiplier = (n: number) => (n > 0 ? clamp(n) : 1);

export default function DieForm({ die, tools, onSubmit }: DieFormProps) {
  const initial = die?.config;
  const [min, setMin] = useState(initial?.min ?? 1);
  const [max, setMax] = useState(initial?.max ?? 6);
  const [multiplier, setMultiplier] = useState(initial?.multiplier ?? 1);
  const [name, setName] = useState(
    initial && hasCustomTitle(initial) ? initial.title : "",
  );
  // The groove only ever widens, so its scale never shifts under a thumb.
  const [groove, setGroove] = useState([Math.min(0, min), Math.max(20, max)]);
  const widen = (value: number) =>
    setGroove(([lo, hi]) => [Math.min(lo, value), Math.max(hi, value)]);

  const commitMin = (value: number) => {
    setMin(value);
    if (value > max) setMax(value);
    widen(value);
  };
  const commitMax = (value: number) => {
    setMax(value);
    if (value < min) setMin(value);
    widen(value);
  };

  const low = Math.min(min, max);
  const high = Math.max(min, max);
  const config: DiceConfig = {
    min: low,
    max: high,
    multiplier,
    title: name.trim() || generateTitle(low, high, multiplier),
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(config);
  };

  return (
    <form className="form" noValidate onSubmit={handleSubmit}>
      <div className="form__top">
        <div className="form__die">
          <DieFace
            text="?"
            label={faceLabel(config)}
            min={low}
            max={high}
            multiplier={multiplier}
            hue={die?.hue ?? null}
            locked={die?.isLocked}
          />
        </div>
        {tools}
      </div>

      <div className="form__range">
        <Stepper
          label="Lowest"
          value={min}
          parse={parseBound}
          onChange={setMin}
          onCommit={commitMin}
        />
        <span className="form__glyph" aria-hidden="true">–</span>
        <Stepper
          label="Highest"
          value={max}
          parse={parseBound}
          onChange={setMax}
          onCommit={commitMax}
        />
      </div>

      <Slider.Root
        className="groove"
        min={Math.min(groove[0], low)}
        max={Math.max(groove[1], high)}
        value={[low, high]}
        onValueChange={([lo, hi]) => {
          setMin(lo);
          setMax(hi);
        }}
      >
        <Slider.Track className="groove__track">
          <Slider.Range className="groove__range" />
        </Slider.Track>
        <Slider.Thumb className="groove__knob" aria-label="Lowest" />
        <Slider.Thumb className="groove__knob" aria-label="Highest" />
      </Slider.Root>

      <div className="form__extras">
        <span className="form__glyph" aria-hidden="true">×</span>
        <Stepper
          label="Multiplier"
          value={multiplier}
          floor={1}
          parse={parseMultiplier}
          onChange={setMultiplier}
          onCommit={setMultiplier}
        />
        <input
          type="text"
          className="nameplate-input"
          aria-label="Name"
          autoComplete="off"
          value={name}
          placeholder={generateTitle(low, high, multiplier)}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <button
        type="submit"
        className="plate form__submit"
        aria-label={die ? "Save die" : "Add die"}
      >
        {die ? <Check strokeWidth={3} /> : <Plus strokeWidth={3} />}
      </button>
    </form>
  );
}
