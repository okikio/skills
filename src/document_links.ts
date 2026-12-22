import { dirname, resolve } from "node:path";
import { markdownLinks } from "./guidance_markdown.ts";

/** Check local Markdown destinations without fetching external links. */
export async function missingDocumentLinks(
  root: string,
  path: string,
  source: string,
): Promise<string[]> {
  const missing: string[] = [];
  for (const { url } of markdownLinks(source)) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(url)) continue;
    const target = url.split(/[?#]/, 1)[0];
    if (!target) continue;
    try {
      await Deno.stat(resolve(root, dirname(path), decodeURIComponent(target)));
    } catch (error) {
      if (
        !(error instanceof Deno.errors.NotFound || error instanceof URIError)
      ) {
        throw error;
      }
      missing.push(url);
    }
  }
  return missing;
}
