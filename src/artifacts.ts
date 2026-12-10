import { ArtifactEvidenceSchema } from "./protocol.ts";
import type { ArtifactEvidenceType } from "./protocol.ts";
import type { FileSnapshotType, SnapshotType } from "./tree.ts";

/** Bounded source evidence, captured by the harness rather than claimed by a model. */
export function capture(
  before: SnapshotType,
  after: SnapshotType,
): ArtifactEvidenceType {
  const changed = [...new Set([...before.keys(), ...after.keys()])]
    .filter((path) => before.get(path)?.digest !== after.get(path)?.digest)
    .sort();
  let remaining = 131_072;
  function content(file: FileSnapshotType | undefined) {
    if (!file) return undefined;
    if (file.text === undefined) {
      return {
        digest: file.digest,
        omitted: "binary-or-large" as const,
        truncated: false,
      };
    }
    const limit = Math.min(16_384, remaining);
    if (limit === 0) {
      return {
        digest: file.digest,
        omitted: "budget" as const,
        truncated: false,
      };
    }
    const text = file.text.slice(0, limit);
    remaining -= text.length;
    return {
      digest: file.digest,
      text,
      truncated: text.length < file.text.length,
    };
  }
  return ArtifactEvidenceSchema.parse({
    schemaVersion: 1,
    files: changed.slice(0, 100).map((path) => ({
      path: path.replaceAll("\\", "/"),
      before: content(before.get(path)),
      after: content(after.get(path)),
    })),
    omittedFiles: Math.max(0, changed.length - 100),
  });
}
