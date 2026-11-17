import { type FileFormat } from "../enums/file.enum";
import { contentToJson } from "../lib/utils/jsonAdapter";

export type StructuralChange = {
  path: string;
  type: "added" | "removed" | "changed";
  before?: unknown;
  after?: unknown;
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const joinPath = (base: string, key: string | number) =>
  typeof key === "number" ? `${base}[${key}]` : base ? `${base}.${key}` : key;

export const diffValues = (
  a: unknown,
  b: unknown,
  path = "",
  out: StructuralChange[] = []
): StructuralChange[] => {
  if (isObject(a) && isObject(b)) {
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const p = joinPath(path, key);
      if (!(key in a)) out.push({ path: p, type: "added", after: b[key] });
      else if (!(key in b)) out.push({ path: p, type: "removed", before: a[key] });
      else diffValues(a[key], b[key], p, out);
    }
  } else if (Array.isArray(a) && Array.isArray(b)) {
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const p = joinPath(path, i);
      if (i >= a.length) out.push({ path: p, type: "added", after: b[i] });
      else if (i >= b.length) out.push({ path: p, type: "removed", before: a[i] });
      else diffValues(a[i], b[i], p, out);
    }
  } else if (!Object.is(a, b)) {
    out.push({ path: path || "(root)", type: "changed", before: a, after: b });
  }
  return out;
};

export const getStructuralDiff = async (
  original: string,
  modified: string,
  format: FileFormat
): Promise<StructuralChange[]> => {
  const [a, b] = await Promise.all([
    contentToJson(original, format),
    contentToJson(modified, format),
  ]);
  return diffValues(a, b);
};
