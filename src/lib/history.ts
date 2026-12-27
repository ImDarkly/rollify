import useDiceStore from "@/zustand/diceStore";

/**
 * zundo writes straight to the inner store, so `persist` never sees a time
 * jump. Save it here, in the same shape persist uses, so a reload keeps it.
 */
const saveCurrent = () => {
  const { name, storage, version } = useDiceStore.persist.getOptions();
  if (!name || !storage) return;
  void storage.setItem(name, {
    state: { dice: useDiceStore.getState().dice },
    version,
  });
};

export const undo = () => {
  useDiceStore.temporal.getState().undo();
  saveCurrent();
};

export const redo = () => {
  useDiceStore.temporal.getState().redo();
  saveCurrent();
};
