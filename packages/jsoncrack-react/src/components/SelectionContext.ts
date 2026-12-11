import { createContext } from "react";

export const SelectionContext = createContext<{
  selectedIds: ReadonlySet<string>;
  toggleSelect: (id: string) => void;
}>({
  selectedIds: new Set(),
  toggleSelect: () => {},
});
