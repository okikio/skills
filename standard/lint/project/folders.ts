/** Read the folder around a file.
 * @module
 */
import { readdirSync } from "node:fs";
import { isCode } from "../engine/files.ts";

const folders = new Map<string, readonly string[]>();

function list(folder: string): readonly string[] {
  try {
    return readdirSync(folder).filter(isCode).sort();
  } catch {
    // An editor can lint a file that is not saved yet.
    return [];
  }
}

/** List the code files of a folder, sorted. A run reads each folder once. */
export function siblings(folder: string): readonly string[] {
  const names = folders.get(folder) ?? list(folder);
  folders.set(folder, names);
  return names;
}
