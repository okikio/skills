import { basename, extname } from "node:path";
import { readFileSync } from "node:fs";
// engine/files.ts
/** Read the name of a file: `pay.handler.test.ts` is `pay`, with two roles.
* @module
*/
const javascript = /* @__PURE__ */ new Set([
	".js",
	".jsx",
	".mjs",
	".cjs"
]);
const typescript = /* @__PURE__ */ new Set([
	".ts",
	".tsx",
	".mts",
	".cts"
]);
/** Whether a linter reads this file as code. */
const isCode = (path) => typescript.has(extname(path)) || javascript.has(extname(path));
/** Whether a file is JavaScript. */
const isJavaScript = (path) => javascript.has(extname(path));
/** Read the name of a file. */
function nameOf(path) {
	const base = basename(path);
	const extension = extname(base);
	const [stem = "", ...roles] = base.slice(0, base.length - extension.length).split(".");
	return {
		base,
		stem,
		roles,
		extension
	};
}
/** Split a path at each folder, on every system. */
const partsOf = (path) => path.replaceAll("\\", "/").split("/").filter(Boolean);
/** Whether a file is a test: `queue.test.ts`, or `queue_test.ts` as Deno writes it. */
function isTest(path) {
	const { stem, roles } = nameOf(path);
	return isCode(path) && (roles.at(-1) === "test" || stem.endsWith("_test"));
}
/** Whether a file is a benchmark. */
const isBenchmark = (path) => isCode(path) && nameOf(path).roles.at(-1) === "bench";
/** Whether a tool writes this file. Its generator owns the size and the comments. */
function isGenerated(path) {
	const role = nameOf(path).roles.at(-1);
	return isCode(path) && (role === "generated" || role === "gen");
}
const supportRoles = /* @__PURE__ */ new Set([
	"test",
	"spec",
	"bench",
	"types"
]);
const supportFolders = /* @__PURE__ */ new Set([
	"bench",
	"fixtures",
	"test",
	"testing",
	"tests"
]);
/** Whether a file is a test, a benchmark, or something that supports them. */
function isSupport(path) {
	const { stem, roles } = nameOf(path);
	if (isCode(path) && supportRoles.has(roles.at(-1) ?? "")) return true;
	if (stem.endsWith("_test") || stem.endsWith("_bench")) return true;
	return partsOf(path).slice(0, -1).some((part) => supportFolders.has(part));
}
// project/jsonc.ts
/** Read JSON that may have comments and trailing commas.
* @module
* The plugin has no dependency, so it runs from a folder of skills too. The checks
* in `structure/` use `jsonc-parser`, because they also repair a file.
*/
/** Return the position after the string that starts at `start`. */
function stringEnd(text, start) {
	for (let at = start + 1; at < text.length; at++) if (text[at] === "\\") at++;
	else if (text[at] === "\"") return at + 1;
	return text.length;
}
/** Return the position after the comment that starts at `start`. */
function commentEnd(text, start) {
	const isLine = text[start + 1] === "/";
	const end = text.indexOf(isLine ? "\n" : "*/", start + 2);
	if (end < 0) return text.length;
	return isLine ? end : end + 2;
}
/** Remove what JSON does not have. It reads each character once. */
function plainJson(text) {
	let plain = "";
	/** Where the last comma is in `plain`, when nothing came after it. */
	let comma = -1;
	for (let at = 0; at < text.length;) {
		const letter = text[at] ?? "";
		const next = text[at + 1];
		if (letter === "/" && (next === "/" || next === "*")) {
			at = commentEnd(text, at);
			continue;
		}
		const end = letter === "\"" ? stringEnd(text, at) : at + 1;
		if (comma >= 0 && (letter === "}" || letter === "]")) plain = plain.slice(0, comma) + plain.slice(comma + 1);
		if (letter === ",") comma = plain.length;
		else if (letter.trim()) comma = -1;
		plain += text.slice(at, end);
		at = end;
	}
	return plain;
}
/** Return the fields of an object. Anything else has none. */
function fields(value) {
	if (!value || typeof value !== "object" || Array.isArray(value)) return {};
	return value;
}
/** Read a JSON file. A file that is absent or invalid counts as empty, because
* another tool reports it. */
function readFields(path) {
	try {
		return fields(JSON.parse(plainJson(readFileSync(path, "utf8"))));
	} catch {
		return {};
	}
}
// engine/imports.ts
/** Visit every place that names a module, `import type` and `import()` included. */
const eachImport = (check) => ({
	ImportDeclaration: ({ source }) => check(source),
	ExportAllDeclaration: ({ source }) => check(source),
	ExportNamedDeclaration({ source }) {
		if (source) check(source);
	},
	ImportExpression({ source }) {
		if (source.type === "Literal" && typeof source.value === "string") check(source);
	}
});
/** A name with the quotes that the file has. */
function quoted({ raw }, name) {
	const quote = raw?.[0] ?? "\"";
	return `${quote}${name}${quote}`;
}
/** Read the name of a module. A relative path has a `path` and no `name`. */
function specifierOf(value) {
	if (value.startsWith(".") || value.startsWith("#") || value.startsWith("/")) return {
		scheme: "",
		name: "",
		version: "",
		path: value
	};
	const colon = value.indexOf(":");
	const scheme = value.slice(0, colon + 1);
	let rest = value.slice(colon + 1);
	if (scheme === "http:" || scheme === "https:") return {
		scheme,
		name: "",
		version: "",
		path: rest
	};
	if (rest.startsWith("/")) rest = rest.slice(1);
	const [first = "", second = "", ...more] = rest.split("/");
	const isScoped = first.startsWith("@");
	const own = isScoped ? `${first}/${second}` : first;
	const below = isScoped ? more : [second, ...more].filter(Boolean);
	const at = own.indexOf("@", 1);
	return {
		scheme,
		name: at < 0 ? own : own.slice(0, at),
		version: at < 0 ? "" : own.slice(at + 1),
		path: below.map((part) => `/${part}`).join("")
	};
}
export { eachImport, fields, isBenchmark, isCode, isGenerated, isJavaScript, isSupport, isTest, nameOf, partsOf, quoted, readFields, specifierOf };
