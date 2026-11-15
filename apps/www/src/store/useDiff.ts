import { create } from "zustand";

type Side = "original" | "modified";

interface DiffStates {
  original: string;
  modified: string;
  errors: Record<Side, string | null>;
}

interface DiffActions {
  setOriginal: (v: string) => void;
  setModified: (v: string) => void;
  initFrom: (contents: string) => void;
  setSideError: (side: Side, error: string | null) => void;
}

const useDiff = create<DiffStates & DiffActions>()(set => ({
  original: "",
  modified: "",
  errors: { original: null, modified: null },
  setOriginal: original => set({ original }),
  setModified: modified => set({ modified }),
  initFrom: contents => set({ original: contents, modified: contents }),
  setSideError: (side, error) => set(state => ({ errors: { ...state.errors, [side]: error } })),
}));

export default useDiff;
