import type { DiffOnMount } from "@monaco-editor/react";
import { create } from "zustand";

type Side = "original" | "modified";
type DiffEditorInstance = Parameters<DiffOnMount>[0];

interface DiffStates {
  original: string;
  modified: string;
  errors: Record<Side, string | null>;
  importTarget: Side | null;
  diffEditor: DiffEditorInstance | null;
}

interface DiffActions {
  setOriginal: (v: string) => void;
  setModified: (v: string) => void;
  initFrom: (contents: string) => void;
  setSideError: (side: Side, error: string | null) => void;
  setImportTarget: (side: Side | null) => void;
  setDiffEditor: (editor: DiffEditorInstance | null) => void;
  setSideContent: (side: Side, text: string) => void;
}

const useDiff = create<DiffStates & DiffActions>()((set, get) => ({
  original: "",
  modified: "",
  errors: { original: null, modified: null },
  importTarget: null,
  diffEditor: null,
  setOriginal: original => set({ original }),
  setModified: modified => set({ modified }),
  initFrom: contents => set({ original: contents, modified: contents }),
  setSideError: (side, error) => set(state => ({ errors: { ...state.errors, [side]: error } })),
  setImportTarget: importTarget => set({ importTarget }),
  setDiffEditor: diffEditor => set({ diffEditor }),
  setSideContent: (side, text) => {
    const model = get().diffEditor?.getModel()?.[side];
    if (!model) return;
    model.pushEditOperations([], [{ range: model.getFullModelRange(), text }], () => null);
  },
}));

export default useDiff;
