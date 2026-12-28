/** Names that say nothing about what is inside. */
const vague = new Set([
  "base",
  "common",
  "core",
  "general",
  "helper",
  "helpers",
  "misc",
  "shared",
  "stuff",
  "util",
  "utilities",
  "utils",
]);

/** Whether a file or a folder with this name can hold anything. */
export const isVague = (name: string): boolean => vague.has(name);
