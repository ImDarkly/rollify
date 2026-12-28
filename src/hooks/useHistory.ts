import { useEffect } from "react";
import { useStore } from "zustand";
import useDiceStore from "@/zustand/diceStore";
import { redo, undo } from "@/lib/history";

export default function useHistory(onTimeJump: () => void) {
  const canUndo = useStore(
    useDiceStore.temporal,
    (s) => s.pastStates.length > 0,
  );
  const canRedo = useStore(
    useDiceStore.temporal,
    (s) => s.futureStates.length > 0,
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      if (e.target instanceof HTMLInputElement) return;
      const key = e.key.toLowerCase();
      const isRedo = key === "y" || (key === "z" && e.shiftKey);
      if (!isRedo && key !== "z") return;
      e.preventDefault();
      onTimeJump();
      (isRedo ? redo : undo)();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onTimeJump]);

  return { canUndo, canRedo };
}
