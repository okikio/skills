import type { Definition, Image, Link, Nodes } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toMarkdown } from "mdast-util-to-markdown";
import { isMap, parseDocument } from "yaml";
import { z } from "zod";
import { SkillIdSchema } from "./paths.ts";

/** Metadata defined by the portable Agent Skills format. */
export const SkillMetadataSchema = z.strictObject({
  /** Portable identifier; it must match the containing skill directory. */
  name: SkillIdSchema,
  /** Discovery text that tells the host which tasks should activate this skill. */
  description: z.string().trim().min(1).max(1024),
  /** Declared reuse terms; packaging must still preserve applicable notices. */
  license: z.string().optional(),
  /** Host or environment requirements supplied by the skill author. */
  compatibility: z.string().min(1).max(500).optional(),
  /** Optional string metadata retained without inventing provider behavior. */
  metadata: z.record(z.string(), z.string()).optional(),
  /** Host-specific tool hint; this field never grants platform authorization. */
  "allowed-tools": z.string().optional(),
});

/** Validated portable metadata, independent of a particular agent host. */
export type SkillMetadataType = z.infer<typeof SkillMetadataSchema>;

/** Link-bearing syntax nodes provided by the maintained Markdown parser. */
type LinkNode = Definition | Image | Link;

/** A real Markdown link, image or reference definition and its source range. */
export interface MarkdownLink {
  /** Decoded Markdown destination, including any query or fragment. */
  readonly url: string;
  /** Inclusive UTF-16 offset in the original document. */
  readonly start: number;
  /** Exclusive UTF-16 offset in the original document. */
  readonly end: number;
}

/** Find leading delimiters without assuming that their content is metadata. */
function leadingBlock(
  source: string,
): { text: string; end: number } | undefined {
  const opening = source.match(/^---\r?\n/);
  if (!opening) return undefined;
  const rest = source.slice(opening[0].length);
  const closing = /^---[ \t]*\r?$/m.exec(rest);
  if (!closing) return undefined;
  return {
    text: rest.slice(0, closing.index),
    end: opening[0].length + closing.index + closing[0].length,
  };
}

/**
 * Recognize metadata only when the delimited content is a valid YAML mapping.
 * Two Markdown thematic rules can enclose ordinary prose and links; those must
 * remain part of the document graph instead of disappearing as frontmatter.
 */
function frontmatter(
  source: string,
): { text: string; end: number } | undefined {
  const block = leadingBlock(source);
  if (!block) return undefined;
  const document = parseDocument(block.text, { uniqueKeys: true });
  if (document.errors.length > 0 || !isMap(document.contents)) return undefined;
  return block;
}

/** Parse actual YAML, including duplicate-key errors and non-string metadata. */
export function skillMetadata(
  source: string,
  expectedName: string,
): SkillMetadataType {
  const block = leadingBlock(source);
  if (!block) throw new Error("SKILL.md must begin with YAML frontmatter");
  const document = parseDocument(block.text, { uniqueKeys: true });
  if (document.errors.length > 0) {
    throw new Error(document.errors.map((error) => error.message).join("\n"));
  }
  const metadata = SkillMetadataSchema.parse(
    document.toJS({ maxAliasCount: 0 }),
  );
  if (metadata.name !== expectedName) {
    throw new Error(
      `Skill name ${metadata.name} does not match ${expectedName}`,
    );
  }
  return metadata;
}

/** Keep source offsets while excluding YAML values from Markdown navigation. */
export function markdown(source: string) {
  const block = frontmatter(source);
  const input = block
    ? source.slice(0, block.end).replace(/[^\r\n]/g, " ") +
      source.slice(block.end)
    : source;
  return fromMarkdown(input);
}

/** Visit syntax nodes without inspecting text inside code fences or code spans. */
function visit(node: Nodes, action: (node: Nodes) => void): void {
  action(node);
  if ("children" in node) {
    for (const child of node.children) visit(child, action);
  }
}

/** Narrow destinations to parser-owned nodes, including reference-style links. */
function isLink(node: Nodes): node is LinkNode {
  return node.type === "link" || node.type === "image" ||
    node.type === "definition";
}

/** Return real Markdown destinations; example links inside code remain literal. */
export function markdownLinks(source: string): MarkdownLink[] {
  const links: MarkdownLink[] = [];
  visit(markdown(source), (node) => {
    if (!isLink(node)) return;
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) {
      throw new Error("Markdown parser omitted source offsets for a link");
    }
    links.push({ url: node.url, start, end });
  });
  return links;
}

/**
 * Rewrite changed link nodes only. The Markdown serializer owns escaping;
 * original prose, whitespace and code examples outside those nodes stay intact.
 * An outer link absorbs edits to a nested image, so replacements never overlap.
 */
export function rewriteMarkdown(
  source: string,
  destination: (url: string) => string,
): string {
  const edits: { start: number; end: number; text: string }[] = [];
  function rewrite(node: Nodes): boolean {
    const before = edits.length;
    let changed = false;
    if ("children" in node) {
      for (const child of node.children) changed = rewrite(child) || changed;
    }
    if (isLink(node)) {
      const url = destination(node.url);
      changed = changed || url !== node.url;
      node.url = url;
      if (changed) {
        const start = node.position?.start.offset;
        const end = node.position?.end.offset;
        if (start === undefined || end === undefined) {
          throw new Error("Markdown parser omitted source offsets for a link");
        }
        edits.splice(before);
        edits.push({ start, end, text: toMarkdown(node).trimEnd() });
      }
    }
    return changed;
  }
  rewrite(markdown(source));
  let result = source;
  for (const edit of edits.sort((left, right) => right.start - left.start)) {
    result = result.slice(0, edit.start) + edit.text + result.slice(edit.end);
  }
  return result;
}
