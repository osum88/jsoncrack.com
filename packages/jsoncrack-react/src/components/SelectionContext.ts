import { createContext } from "react";

export const SelectionContext = createContext<{ selectedIds: ReadonlySet<string> }>({
  selectedIds: new Set(),
});
