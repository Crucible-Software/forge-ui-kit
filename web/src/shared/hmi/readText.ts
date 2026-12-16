import type { PropertyTree } from '@inductiveautomation/perspective-client'

/** Reads a text prop. Unlike `tree.readString`, a null binding gives empty text and not the word "null". */
export function readText(tree: PropertyTree, path: string): string {
  const raw: unknown = tree.read(path, '')
  return raw === null || raw === undefined || typeof raw === 'object' ? '' : String(raw)
}
