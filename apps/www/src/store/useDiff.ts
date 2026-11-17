import type { DiffOnMount } from "@monaco-editor/react";
import { create } from "zustand";
import { FileFormat } from "../enums/file.enum";
import { contentToJson, jsonToContent } from "../lib/utils/jsonAdapter";
import type { StructuralChange } from "../utils/structuralDiff";

type Side = "original" | "modified";
type DiffEditorInstance = Parameters<DiffOnMount>[0];

interface DiffStates {
  original: string;
  modified: string;
  errors: Record<Side, string | null>;
  importTarget: Side | null;
  diffEditor: DiffEditorInstance | null;
  format: FileFormat;
  changes: StructuralChange[];
}

interface DiffActions {
  setOriginal: (v: string) => void;
  setModified: (v: string) => void;
  setSideError: (side: Side, error: string | null) => void;
  setImportTarget: (side: Side | null) => void;
  setDiffEditor: (editor: DiffEditorInstance | null) => void;
  setSideContent: (side: Side, text: string) => void;
  setFormat: (format: FileFormat) => Promise<void>;
  setChanges: (changes: StructuralChange[]) => void;
}

const useDiff = create<DiffStates & DiffActions>()((set, get) => ({
  original: "",
  modified: "",
  errors: { original: null, modified: null },
  importTarget: null,
  diffEditor: null,
  format: FileFormat.JSON,
  changes: [],

  setOriginal: original => set({ original }),
  setModified: modified => set({ modified }),
  setSideError: (side, error) => set(state => ({ errors: { ...state.errors, [side]: error } })),
  setImportTarget: importTarget => set({ importTarget }),
  setDiffEditor: diffEditor => set({ diffEditor }),
  setSideContent: (side, text) => {
    const model = get().diffEditor?.getModel()?.[side];
    if (!model) return;
    model.pushEditOperations([], [{ range: model.getFullModelRange(), text }], () => null);
  },
  setFormat: async format => {
    const prevFormat = get().format;
    if (prevFormat === format) return;

    const models = get().diffEditor?.getModel();
    if (!models || models.original.isDisposed() || models.modified.isDisposed()) return;

    set({ format });

    const convert = async (text: string) => {
      if (!text.trim()) return text;
      try {
        const json = await contentToJson(text, prevFormat);
        return await jsonToContent(JSON.stringify(json, null, 2), format);
      } catch {
        return text;
      }
    };

    const { original, modified } = get();
    const [newOriginal, newModified] = await Promise.all([convert(original), convert(modified)]);

    const { setSideContent } = get();
    if (newOriginal !== original) setSideContent("original", newOriginal);
    if (newModified !== modified) setSideContent("modified", newModified);
  },
  setChanges: changes => set({ changes }),
}));

export default useDiff;
