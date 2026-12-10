// Explicit Node executable host, excluded from the browser entry graph.
import { readFile } from 'node:fs/promises';
export async function load(path) { return await readFile(path, 'utf8'); }
