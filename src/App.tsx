import { ReactNode, useCallback, useEffect, useState } from "react";
import { MotionConfig, useAnimationControls, motion } from "framer-motion";
import { Drawer } from "vaul";
import {
  Lock,
  LockOpen,
  Pencil,
  Plus,
  Redo2,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import useDiceStore from "@/zustand/diceStore";
import useHistory from "@/hooks/useHistory";
import useMediaQuery from "@/hooks/useMediaQuery";
import useRoll from "@/hooks/useRoll";
import DieForm from "@/components/die-form";
import Felt from "@/components/felt";
import Total from "@/components/total";
import { redo, undo } from "@/lib/history";
import { DiceConfig, DieType } from "@/lib/types";
import { cn } from "@/lib/utils";

const UNDO_GLOW_MS = 5000;

const formKey = ({ id, config: c }: DieType) =>
  [id, c.min, c.max, c.multiplier, c.title].join("|");

export default function App() {
  const dice = useDiceStore((s) => s.dice);
  const createDice = useDiceStore((s) => s.createDice);
  const updateDice = useDiceStore((s) => s.updateDice);
  const removeDice = useDiceStore((s) => s.removeDice);

  const isWide = useMediaQuery("(min-width: 900px) and (min-height: 560px)");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [drawer, setDrawer] = useState<"new" | "edit" | null>(null);
  const [made, setMade] = useState(0);
  const [undoGlow, setUndoGlow] = useState(0);
  const [spoken, setSpoken] = useState("");
  const rollPlate = useAnimationControls();

  const { roll, settle, airborne, throwId, finishId } = useRoll();
  const [jumpId, setJumpId] = useState(0);
  const beforeJump = useCallback(() => {
    settle();
    setUndoGlow(0);
    setJumpId((n) => n + 1);
  }, [settle]);
  const { canUndo, canRedo } = useHistory(beforeJump);

  const selected = dice.find((d) => d.id === selectedId);
  const total = dice.reduce(
    (sum, d) => (airborne.has(d.id) ? sum : sum + d.value),
    0,
  );

  useEffect(() => {
    if (!undoGlow) return;
    const timer = window.setTimeout(() => setUndoGlow(0), UNDO_GLOW_MS);
    return () => window.clearTimeout(timer);
  }, [undoGlow]);

  const select = useCallback(
    (id: number | null) =>
      setSelectedId((current) => (current === id ? null : id)),
    [],
  );

  useEffect(() => {
    if (drawer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawer]);

  const handleRoll = () => {
    setSelectedId(null);
    if (roll()) {
      const sum = useDiceStore
        .getState()
        .dice.reduce((acc, d) => acc + d.value, 0);
      setSpoken(`Total ${sum}`);
      return;
    }
    setSpoken(dice.length ? "Every die is locked" : "No dice on the table");
    void rollPlate.start({
      x: [0, -7, 7, -4, 4, 0],
      transition: { duration: 0.3 },
    });
  };

  const handleCreate = (config: DiceConfig) => {
    createDice(config);
    setMade((n) => n + 1);
    setDrawer(null);
  };

  const handleSave = (die: DieType, config: DiceConfig) => {
    const { min, max, multiplier, title } = die.config;
    const reshaped =
      config.min !== min ||
      config.max !== max ||
      config.multiplier !== multiplier;
    if (reshaped) {
      // The old result no longer belongs to this die, so it needs a new roll.
      updateDice(die.id, { config, value: 0, isLocked: false });
    } else if (config.title !== title) {
      updateDice(die.id, { config });
    }
    setSelectedId(null);
    setDrawer(null);
  };

  const handleDelete = (die: DieType) => {
    removeDice(die.id);
    setSelectedId(null);
    setUndoGlow(Date.now());
    setSpoken(`Deleted ${die.config.title}`);
  };

  const timeJump = (jump: () => void) => {
    beforeJump();
    jump();
  };

  const lockButton = (die: DieType) => (
    <button
      type="button"
      className={cn("key", die.isLocked && "key--on")}
      aria-label="Lock"
      aria-pressed={die.isLocked}
      onClick={() => updateDice(die.id, { isLocked: !die.isLocked })}
    >
      {die.isLocked ? <Lock /> : <LockOpen />}
    </button>
  );
  const deleteButton = (die: DieType) => (
    <button
      type="button"
      className="key key--danger"
      aria-label="Delete"
      onClick={() => handleDelete(die)}
    >
      <Trash2 />
    </button>
  );

  const form = (mode: "new" | "edit", tools?: ReactNode) =>
    mode === "edit" && selected ? (
      <DieForm
        key={formKey(selected)}
        die={selected}
        tools={tools}
        onSubmit={(config) => handleSave(selected, config)}
      />
    ) : (
      <DieForm key={`new-${made}`} onSubmit={handleCreate} />
    );

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("table", isWide && "table--wide")}>
        <div className="table__brass" aria-hidden="true">
          <i /><i /><i /><i />
        </div>

        <header className="crest">
          <a
            className="crest__plate"
            href="https://github.com/ImDarkly/rollify"
            target="_blank"
            rel="noreferrer"
            title={`v${__APP_VERSION__} by ImDarkly`}
          >
            Rollify
          </a>
        </header>

        <Felt
          selectedId={selectedId}
          airborne={airborne}
          throwId={throwId}
          jumpId={jumpId}
          onSelect={select}
          onAdd={() =>
            isWide
              ? document.querySelector<HTMLElement>(".form__submit")?.focus()
              : setDrawer("new")
          }
        />

        {isWide && (
          <aside className="board" aria-label={selected ? "Edit die" : "New die"}>
            {form(
              selected ? "edit" : "new",
              selected && (
                <div className="form__tools">
                  {lockButton(selected)}
                  {deleteButton(selected)}
                  <button
                    type="button"
                    className="key"
                    aria-label="Close"
                    onClick={() => setSelectedId(null)}
                  >
                    <X />
                  </button>
                </div>
              ),
            )}
          </aside>
        )}

        <footer className="rail">
          <div className="rail__keys">
            <button
              type="button"
              className={cn("key key--undo", undoGlow > 0 && canUndo && "key--glow")}
              aria-label="Undo"
              disabled={!canUndo}
              onClick={() => timeJump(undo)}
            >
              <Undo2 />
            </button>
            <button
              type="button"
              className="key key--redo"
              aria-label="Redo"
              disabled={!canRedo}
              onClick={() => timeJump(redo)}
            >
              <Redo2 />
            </button>
            {!isWide && (
              <div className="rail__tools">
                {selected ? (
                  <>
                    {lockButton(selected)}
                    <button
                      type="button"
                      className="key"
                      aria-label="Edit"
                      onClick={() => setDrawer("edit")}
                    >
                      <Pencil />
                    </button>
                    {deleteButton(selected)}
                  </>
                ) : (
                  <button
                    type="button"
                    className="key"
                    aria-label="Add a die"
                    onClick={() => setDrawer("new")}
                  >
                    <Plus />
                  </button>
                )}
              </div>
            )}
          </div>
          <Total value={total} finishId={finishId} />
          <motion.div className="rail__roll" animate={rollPlate}>
            <button type="button" className="plate roll" onClick={handleRoll}>
              Roll
            </button>
          </motion.div>
        </footer>

        {!isWide && (
          <Drawer.Root
            open={drawer !== null}
            onOpenChange={(open) => !open && setDrawer(null)}
          >
            <Drawer.Portal>
              <Drawer.Overlay className="shade" />
              <Drawer.Content
                className="drawer"
                aria-describedby={undefined}
                onOpenAutoFocus={(e) => {
                  // Focus the sheet, not a field, so no keyboard pops up.
                  e.preventDefault();
                  (e.currentTarget as HTMLElement).focus();
                }}
              >
                <Drawer.Title className="sr-only">
                  {drawer === "edit" ? "Edit die" : "New die"}
                </Drawer.Title>
                <div className="drawer__pull" aria-hidden="true" />
                {form(drawer ?? "new")}
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.Root>
        )}

        <p className="sr-only" aria-live="polite">
          {spoken}
        </p>
      </div>
    </MotionConfig>
  );
}
