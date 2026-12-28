import { eachImport, fields, isBenchmark, isCode, isGenerated, isJavaScript, isSupport, isTest, nameOf, partsOf, quoted, readFields, specifierOf } from "./imports-e1523352.js";
import { basename, dirname, join as join$1, relative, resolve, sep } from "node:path";
import { existsSync, readdirSync, statSync } from "node:fs";
// engine/tree.ts
/** Return the node around a node. The root of the file has none. */
const outer = (node) => node.parent ?? void 0;
/** Return the text of a string literal, and nothing for another value. */
function stringOf(node) {
	if (node?.type !== "Literal" || typeof node.value !== "string") return;
	return node.value;
}
/** Return the name of a property: `a` for `a: 1`, `"a": 1` and `["a"]: 1`. */
function keyOf(node) {
	if (!node.computed && node.key.type === "Identifier") return node.key.name;
	return stringOf(node.key);
}
/** Return the property that a member reads: `b` for `a.b` and for `a["b"]`. */
function propertyOf({ computed, property }) {
	if (!computed && property.type === "Identifier") return property.name;
	return stringOf(property);
}
/** Return a name with its owners, such as `Deno.env.get`. A name that the program
* computes has no path. */
function pathOf(node) {
	switch (node?.type) {
		case "Identifier": return node.name;
		case "ThisExpression": return "this";
		case "ChainExpression":
		case "TSNonNullExpression": return pathOf(node.expression);
		case "MetaProperty": return `${node.meta.name}.${node.property.name}`;
		case "MemberExpression": {
			const owner = pathOf(node.object);
			const name = propertyOf(node);
			if (owner && name) return `${owner}.${name}`;
			return;
		}
	}
}
/** Return the last name of a path: `sql` for `database.sql`. */
const lastName = (path) => path?.slice(path.lastIndexOf(".") + 1);
/** List the names that a pattern such as `{ a, b: [c] }` declares. */
function declared(node) {
	switch (node?.type) {
		case "Identifier": return [node.name];
		case "AssignmentPattern": return declared(node.left);
		case "RestElement": return declared(node.argument);
		case "ArrayPattern": return node.elements.flatMap(declared);
		case "ObjectPattern": return node.properties.flatMap((item) => declared(item.type === "Property" ? item.value : item));
		default: return [];
	}
}
/** Whether a declaration is exported where it stands. */
function isExported(node) {
	const around = outer(node)?.type;
	return around === "ExportNamedDeclaration" || around === "ExportDefaultDeclaration";
}
/** Return the only statement of a function, or its value when it has no braces. */
function onlyStep(node) {
	if (node?.type !== "ArrowFunctionExpression" && node?.type !== "FunctionExpression") return;
	const { body } = node;
	if (body?.type !== "BlockStatement") return body ?? void 0;
	if (body.body.length !== 1) return;
	const [step] = body.body;
	if (step?.type === "ExpressionStatement") return step.expression;
	if (step?.type === "ReturnStatement") return step.argument ?? void 0;
}
// engine/comments.ts
/** The tree of a file is one object for all rules, and it goes away with the file. */
const indexes = /* @__PURE__ */ new WeakMap();
function indexOf({ sourceCode }) {
	const known = indexes.get(sourceCode.ast);
	if (known) return known;
	const comments = sourceCode.getAllComments();
	const index = {
		comments,
		ends: new Map(comments.map(({ range }, place) => [range[1], place]))
	};
	indexes.set(sourceCode.ast, index);
	return index;
}
/** Return the position after the last character before `end` that is not a space. */
function trimBack(text, end) {
	let at = end;
	while (at > 0 && text.charCodeAt(at - 1) <= 32) at--;
	return at;
}
/** Return the comments that stand directly above a node, the first one first. */
function commentsAbove(context, node) {
	const { comments, ends } = indexOf(context);
	if (comments.length === 0) return [];
	const { text } = context.sourceCode;
	const found = [];
	let at = trimBack(text, node.range[0]);
	for (;;) {
		const comment = comments[ends.get(at) ?? -1];
		if (!comment) return found.reverse();
		found.push(comment);
		at = trimBack(text, comment.range[0]);
	}
}
/** Whether a comment above a node, its statement or its function starts a reason with
* these words. The words are in small letters. */
function hasReason(context, node, words) {
	let around = node;
	while (around) {
		if (commentsAbove(context, around).some(({ value }) => value.toLowerCase().includes(words))) return true;
		around = outer(around);
	}
	return false;
}
/** Remove the stars at the start of each line. */
const prose = (value) => value.split("\n").map((line) => {
	let text = line.trimStart();
	while (text.startsWith("*")) text = text.slice(1);
	return text.trim();
}).join("\n").trim();
/** Return the TSDoc text that belongs to a declaration. A blank line separates a
* note about the file from the declaration under it. */
function docOf(context, node) {
	const comment = commentsAbove(context, node).at(-1);
	if (comment?.type !== "Block" || !comment.value.startsWith("*")) return;
	const gap = context.sourceCode.text.slice(comment.range[1], node.range[0]);
	if (gap.indexOf("\n") !== gap.lastIndexOf("\n")) return;
	return prose(comment.value);
}
// engine/report.ts
/** Join edits into one, with the text between them as it is.
*
* Deno lint applies each edit of a repair by itself, and drops one that touches the
* repair of another rule. An import could then disappear while its uses stay. One
* edit is applied as a whole or not at all. Deno then tries again, up to five times;
* Oxlint repairs a file once in a run, so the next run does the rest.
* @throws {RangeError} When two edits change the same text. */
function join(text, edits) {
	const sorted = edits.toSorted((left, right) => left.range[0] - right.range[0] || left.range[1] - right.range[1]);
	const start = sorted[0]?.range[0] ?? 0;
	let end = start;
	let joined = "";
	for (const { range, text: next } of sorted) {
		if (range[0] < end) throw new RangeError("Two edits change the same text.");
		joined += text.slice(end, range[0]) + next;
		end = range[1];
	}
	return {
		range: [start, end],
		text: joined
	};
}
/** Report one problem. */
function report(context, { at, message, edits }) {
	if (!edits?.length) return context.report({
		node: at,
		message
	});
	const edit = join(context.sourceCode.text, edits);
	context.report({
		node: at,
		message,
		fix: () => edit
	});
}
/** Report a problem about the whole file, at its first line. */
function reportFile(context, message) {
	const { text } = context.sourceCode;
	const end = text.indexOf("\n");
	const range = [0, end < 0 ? text.length : end];
	context.report({
		node: { range },
		message
	});
}
// rules/comments/export-docs.ts
/** List the names that a statement at the top of a module declares. */
function namesOf(node) {
	if (node.type === "VariableDeclaration") return node.declarations.flatMap(({ id }) => declared(id));
	return "id" in node ? declared(node.id) : [];
}
/** List the names that `export { a }` and `export default a` make public later. */
function exportedLater(node) {
	if (node.type === "ExportNamedDeclaration" && !node.source) return node.specifiers.flatMap(({ local }) => declared(local));
	if (node.type !== "ExportDefaultDeclaration") return [];
	return declared(node.declaration);
}
/** Require a TSDoc comment on each public declaration. A later export list can
* make an earlier declaration public, a destructured variable included. */
const exportDocs = {
	meta: { type: "suggestion" },
	create(context) {
		const { filename } = context;
		if (nameOf(filename).roles.at(-1) === "d" || isGenerated(filename)) return {};
		function check(node) {
			const doc = docOf(context, node);
			if (doc && !doc.startsWith("@")) return;
			report(context, {
				at: node,
				message: "Explain this export’s public contract in an attached TSDoc comment."
			});
		}
		return { Program({ body }) {
			const later = new Set(body.flatMap(exportedLater));
			for (const node of body) if (node.type === "ExportNamedDeclaration") {
				if (node.declaration) check(node);
			} else if (node.type === "ExportDefaultDeclaration") {
				if (node.declaration.type !== "Identifier") check(node);
			} else if (namesOf(node).some((name) => later.has(name))) check(node);
		} };
	}
};
// rules/comments/plain-comments.ts
/** Long or fashionable words, and the plain word for each one. */
const plain$1 = /* @__PURE__ */ new Map([
	["utilize", "use"],
	["utilizes", "uses"],
	["utilized", "used"],
	["utilizing", "using"],
	["leverage", "use"],
	["leverages", "uses"],
	["leveraged", "used"],
	["leveraging", "using"],
	["in order to", "to"],
	["prior to", "before"],
	["subsequent to", "after"],
	["due to the fact that", "because"],
	["at this point in time", "now"],
	["functionality", "feature"],
	["facilitates", "helps"],
	["seamlessly", ""]
]);
/** Prose has no tree, so this reads letters. It is a fixed list of words without a
* repeat, so its time grows with the length of the comment and not faster. */
const pattern = new RegExp(`\\b(?:${[...plain$1.keys()].join("|")})\\b`, "gi");
/** Whether a place is between two backticks. A name there is code. */
const isInCode = (text, place) => text.slice(0, place).split("`").length % 2 === 0;
/** Keep the first letter large when it was. */
const likeFirst = (found, word) => found[0] === found[0]?.toLowerCase() ? word : `${word[0]?.toUpperCase()}${word.slice(1)}`;
/** Replace long words in comments, and report an em dash. A name between backticks
* is code, so it stays. */
const plainComments = {
	meta: {
		type: "suggestion",
		fixable: "code"
	},
	create(context) {
		const { sourceCode } = context;
		const at = (start, length) => ({ range: [start, start + length] });
		return { Program() {
			for (const comment of sourceCode.getAllComments()) {
				if (comment.type === "Shebang") continue;
				const first = comment.range[0] + 2;
				for (const { 0: found, index } of comment.value.matchAll(pattern)) {
					if (isInCode(comment.value, index)) continue;
					const phrase = found.toLowerCase();
					const word = plain$1.get(phrase);
					const where = at(first + index, found.length);
					report(context, {
						at: where,
						message: word ? `Write "${word}", not "${phrase}".` : `Leave out "${phrase}".`,
						edits: word ? [{
							...where,
							text: likeFirst(found, word)
						}] : void 0
					});
				}
				const dash = comment.value.indexOf("—");
				if (dash < 0) continue;
				report(context, {
					at: at(first + dash, 1),
					message: "Use a full stop, a colon or a comma. An em dash joins two sentences that are easier to read apart."
				});
			}
		} };
	}
};
// engine/words.ts
/** Split a name into its words.
* @module
* A name has no tree, so the patterns here read letters. Each one is a fixed
* pattern with one way to match, so its time grows with the length of the name.
*/
/** Return the words of a name: `parseHTTPRow2` has `parse`, `HTTP`, `Row` and `2`. */
function wordsOf(name) {
	const runs = name.match(/[A-Z]+|[a-z]+|\d+|[^A-Za-z\d]+/g) ?? [];
	const words = [];
	/** The capital that starts the next word: `R` of `Row` in the run `HTTPR`. */
	let start = "";
	for (const [index, run] of runs.entries()) {
		const next = runs[index + 1] ?? "";
		if (isUpper(run) && /^[a-z]/.test(next)) {
			if (run.length > 1) words.push(run.slice(0, -1));
			start = run.slice(-1);
		} else if (/^[A-Za-z\d]/.test(run)) {
			words.push(start + run);
			start = "";
		}
	}
	return words;
}
/** Whether a name is in `kebab-case`. */
const isKebab = (name) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name);
/** Whether a name is in `PascalCase`. */
const isPascal = (name) => /^[A-Z][A-Za-z0-9]*$/.test(name);
/** Whether a name is in `UPPER_CASE`. One word counts too. */
const isUpper = (name) => /^[A-Z0-9_]+$/.test(name);
/** Whether a name has small letters on both sides of a `_`. */
const isSnake = (name) => /[a-z]_[a-z]/.test(name);
// rules/comments/useful-docs.ts
/** Words that add nothing to a name. */
const filler = new Set("a an and are as by class component constant creates create defines define for from function get gets given handle handles helper holds in instance interface into is it its method new object of on or public return returns represents set sets that the this to type used utility value with".split(" "));
/** Marks of a comment that says more than words: a tag, a link or code. */
const marks = [
	"@",
	"{",
	"`"
];
/** Return the word without a plural `s`. `us` and `is` keep theirs. */
function singular(word) {
	if (word.length > 3 && word.endsWith("s")) return word.slice(0, -1);
	return word;
}
const plainWords = (text) => wordsOf(text).map((word) => singular(word.toLowerCase()));
/** Report "Gets the root" above `getRoot`. It repeats the name, so it hides that
* the contract is not explained. */
const usefulDocs = {
	meta: { type: "suggestion" },
	create(context) {
		function check(node, names) {
			const whole = isExported(node) ? outer(node) ?? node : node;
			const doc = docOf(context, whole);
			if (!doc || marks.some((mark) => doc.includes(mark))) return;
			const known = new Set(names.flatMap(plainWords));
			if (plainWords(doc).some((word) => !known.has(word) && !filler.has(word) && !filler.has(`${word}s`))) return;
			report(context, {
				at: whole,
				message: "This comment repeats the name. Say what the reader cannot see: the reason, the unit, the owner, the limit or the failure."
			});
		}
		const named = (node) => check(node, declared(node.id));
		const keyed = (node) => check(node, [context.sourceCode.getText(node.key)]);
		return {
			FunctionDeclaration: named,
			ClassDeclaration: named,
			TSInterfaceDeclaration: named,
			TSTypeAliasDeclaration: named,
			VariableDeclaration: (node) => check(node, node.declarations.flatMap(({ id }) => declared(id))),
			MethodDefinition: keyed,
			PropertyDefinition: keyed,
			TSPropertySignature: keyed,
			TSMethodSignature: keyed
		};
	}
};
// rules/data/every-row.ts
/** What a project calls its database, or the transaction of it. */
const databases = /* @__PURE__ */ new Set([
	"database",
	"db",
	"transaction",
	"trx",
	"tx"
]);
const writes = /* @__PURE__ */ new Set(["delete", "update"]);
/** Return the names that follow a call: `set` and `where` for
* `database.update(Event).set(…).where(…)`. */
function* stepsAfter(node) {
	let call = node;
	for (;;) {
		const member = outer(call);
		if (member?.type !== "MemberExpression" || member.object !== call) return;
		yield propertyOf(member) ?? "";
		const next = outer(member);
		if (next?.type !== "CallExpression") return;
		call = next;
	}
}
/** Report `database.delete(Event)` and `database.update(Event).set(…)` without
* `where`. One forgotten line then changes every row of the table. When that is the
* plan, say it above: `Every row: a new key signs each session again.` */
const everyRow = {
	meta: { type: "problem" },
	create(context) {
		if (isSupport(context.filename)) return {};
		return { CallExpression(node) {
			const { callee } = node;
			if (callee.type !== "MemberExpression") return;
			const write = propertyOf(callee) ?? "";
			if (!writes.has(write) || node.arguments.length !== 1) return;
			if (!databases.has(lastName(pathOf(callee.object)) ?? "")) return;
			if ([...stepsAfter(node)].includes("where")) return;
			if (hasReason(context, node, "every row:")) return;
			report(context, {
				at: callee,
				message: `This ${write} has no where, so it changes every row. Add one, or give the reason above: \`Every row: …\`.`
			});
		} };
	}
};
// rules/data/raw-sql.ts
/** Tags that send their text to a database. */
const tags = /* @__PURE__ */ new Set([
	"sql",
	"tx",
	"transaction",
	"client",
	"$client"
]);
/** Calls that declare a table. A constraint, a default and an index take SQL there. */
const tables = /* @__PURE__ */ new Set([
	"pgTable",
	"pgSchema",
	"mysqlTable",
	"sqliteTable",
	"clickhouseTable"
]);
const isSql = (node) => node.type === "TaggedTemplateExpression" && tags.has(lastName(pathOf(node.tag)) ?? "");
/** Whether a call declares a table: `pgTable(…)`, or `auditSchema.table(…)`. */
function isTable(path) {
	if (!path) return false;
	if (tables.has(path)) return true;
	const [owner = "", method, ...more] = path.split(".");
	return method === "table" && more.length === 0 && owner.toLowerCase().endsWith("schema");
}
/** Whether SQL text is a piece of other SQL text. The outer one answers for it. */
function isPiece(node) {
	let around = outer(node);
	while (around && !isSql(around)) around = outer(around);
	return around !== void 0;
}
/** Report SQL text without a reason. A query builder knows the tables and the
* columns, so a renamed one is an error at once; text fails on the day that it
* runs. When the builder cannot say it, write why above: `Only raw SQL can do
* this: Drizzle has no full-text search.` */
const rawSql = {
	meta: { type: "suggestion" },
	create(context) {
		if (isSupport(context.filename)) return {};
		const found = [];
		let hasTables = false;
		return {
			TaggedTemplateExpression(node) {
				if (isSql(node)) found.push(node);
			},
			CallExpression(node) {
				const path = pathOf(node.callee);
				if (path === "sql.raw") found.push(node);
				else hasTables ||= isTable(path);
			},
			"Program:exit"() {
				if (hasTables) return;
				for (const node of found) {
					if (isPiece(node) || hasReason(context, node, "only raw sql")) continue;
					report(context, {
						at: node,
						message: "Write this with the query builder. If it cannot, give the reason above: `Only raw SQL can do this: …`."
					});
				}
			}
		};
	}
};
// rules/files/vague.ts
/** Names that say nothing about what is inside. */
const vague = /* @__PURE__ */ new Set([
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
	"utils"
]);
/** Whether a file or a folder with this name can hold anything. */
const isVague = (name) => vague.has(name);
// rules/files/file-name.ts
/** Characters that a router reads at the start of a file name. */
const routeMarks = /* @__PURE__ */ new Set([
	"[",
	"(",
	"$",
	"+"
]);
/** Deno's own suffixes for a test and a benchmark. */
const denoSuffixes = ["_test", "_bench"];
/** Return the name without what a framework adds: a `_` before it, and `_test`. */
function ownName(stem) {
	let name = stem;
	while (name.startsWith("_")) name = name.slice(1);
	const suffix = denoSuffixes.find((item) => name.endsWith(item));
	return suffix ? name.slice(0, -suffix.length) : name;
}
/** Return what is wrong with the name of a file. */
function wrong$1(path) {
	const { base, stem, roles, extension } = nameOf(path);
	const own = ownName(stem);
	if (routeMarks.has(base[0] ?? "") || own === "") return;
	if (roles.includes("spec")) return `Name it ${base.replace(".spec.", ".test.")}. One suffix finds every test.`;
	if (!(extension === ".astro" && isPascal(own)) && !isKebab(own)) return `Use kebab-case for the file name ${base}.`;
	if (isVague(own)) return `"${own}" can hold anything. Name the file after what it does.`;
	const folder = basename(dirname(path));
	const concept = folder.endsWith("s") ? folder.slice(0, -1) : folder;
	if (concept.length > 2 && own.startsWith(`${concept}-`)) return `The folder already says "${folder}". Name the file ${base.slice(base.indexOf(concept) + concept.length + 1)}.`;
}
/** Name a file after its one concept, in kebab-case, without its folder's name.
* A route file keeps the characters that its framework reads. */
const fileName = {
	meta: { type: "suggestion" },
	create(context) {
		return { Program() {
			const message = wrong$1(context.filename);
			if (message) reportFile(context, message);
		} };
	}
};
// rules/files/file-size.ts
const limit$2 = 500;
/** Count the lines. The break at the end of the last line starts no new one. */
function linesOf(text) {
	let lines = 1;
	let at = text.indexOf("\n");
	while (at >= 0 && at < text.length - 1) {
		lines++;
		at = text.indexOf("\n", at + 1);
	}
	return lines;
}
/** Report a file of more than 500 lines. From about 300 lines, look for a second
* responsibility: keep the main idea in the file and move the details out. */
const fileSize = {
	meta: { type: "suggestion" },
	create(context) {
		return { Program() {
			if (isGenerated(context.filename)) return;
			const lines = linesOf(context.sourceCode.text);
			if (lines <= limit$2) return;
			reportFile(context, `${lines} lines exceed ${limit$2}. Split by responsibility.`);
		} };
	}
};
// project/folders.ts
/** Read the folder around a file.
* @module
*/
const folders = /* @__PURE__ */ new Map();
function list(folder) {
	try {
		return readdirSync(folder).filter(isCode).sort();
	} catch {
		return [];
	}
}
/** List the code files of a folder, sorted. A run reads each folder once. */
function siblings(folder) {
	const names = folders.get(folder) ?? list(folder);
	folders.set(folder, names);
	return names;
}
// project/packages.ts
/** Find the package that owns a file, and the names under which others import it.
* @module
* The rules about paths read `package.json`, `deno.json` and folder names. Every
* answer is kept, so a run reads each folder once. Nothing is written.
*/
const packages = /* @__PURE__ */ new Map();
const denoFiles = ["deno.json", "deno.jsonc"];
const manifests = ["package.json", ...denoFiles];
/** Read one entry of `imports`: `"#/*": "./*"` in package.json, and `"#/": "./"` in
* deno.json. */
function rootOf(root, name, target) {
	const prefix = name.endsWith("*") ? name.slice(0, -1) : name;
	if (!prefix.startsWith("#") || !prefix.endsWith("/")) return [];
	if (typeof target !== "string" || !target.startsWith("./")) return [];
	const folder = target.endsWith("*") ? target.slice(0, -1) : target;
	if (!folder.endsWith("/") || folder.includes("*")) return [];
	return [{
		name: prefix,
		folder: join$1(root, folder)
	}];
}
function read$1(root) {
	const node = readFields(join$1(root, "package.json"));
	const deno = denoFiles.map((name) => readFields(join$1(root, name))).find((value) => Object.keys(value).length > 0) ?? {};
	const name = String(node.name ?? deno.name ?? "");
	const listed = node.exports ?? deno.exports;
	const exports = typeof listed === "string" ? { ".": listed } : fields(listed);
	const imports = {
		...fields(deno.imports),
		...fields(node.imports)
	};
	return {
		root,
		name,
		roots: Object.entries(imports).flatMap(([own, target]) => rootOf(root, own, target)).sort((left, right) => right.folder.length - left.folder.length),
		dependencies: /* @__PURE__ */ new Set([...[
			"dependencies",
			"devDependencies",
			"peerDependencies"
		].flatMap((field) => Object.keys(fields(node[field]))), ...Object.keys(fields(deno.imports))]),
		exported: new Map(Object.entries(exports).flatMap(([path, file]) => typeof file === "string" ? [[join$1(root, file), name + path.slice(1)]] : []))
	};
}
/** Return the package around a folder. */
function packageOf(folder) {
	if (packages.has(folder)) return packages.get(folder);
	const parent = dirname(folder);
	const isRoot = manifests.some((name) => existsSync(join$1(folder, name)));
	const above = parent === folder ? void 0 : packageOf(parent);
	const found = isRoot ? read$1(folder) : above;
	packages.set(folder, found);
	return found;
}
/** Return the short name of a file, such as `#/store/rows.ts`, or nothing when no
* mapping of its package reaches it. */
function shortName$1({ roots }, path) {
	for (const { name, folder } of roots) {
		const rest = relative(folder, path).replaceAll("\\", "/");
		if (!rest.startsWith("../")) return name + rest;
	}
}
// rules/files/folder-name.ts
/** Folders that group code by the kind of syntax. */
const syntax = /* @__PURE__ */ new Set([
	"classes",
	"functions",
	"interfaces",
	"enums"
]);
/** Folders whose tree is the address of a page. */
const routes = /* @__PURE__ */ new Set([
	"pages",
	"routes",
	"app"
]);
const testFolders = /* @__PURE__ */ new Set(["test", "tests"]);
const limit$1 = 4;
/** Whether a tree of tests repeats the tree of the source: `tests/unit/src/…`. */
function copiesSource(parts) {
	return parts.some((part, index) => {
		if (!testFolders.has(part)) return false;
		const next = parts[index + 1];
		return next === "src" || next === "unit" && parts[index + 2] === "src";
	});
}
/** Return what is wrong with a folder, from its path in the package. */
function wrong(parts) {
	const last = parts.at(-1) ?? "";
	const bad = parts.find(isVague);
	if (bad) return `The folder "${bad}" can hold anything. Name the capability, or move each file to its owner.`;
	if (syntax.has(last)) return `Group by capability, not by kind of syntax ("${last}").`;
	if (last === "__tests__" || last === "__mocks__") return "Put the test beside its source as `name.test.ts`.";
	if (copiesSource(parts)) return "Do not copy the source tree under tests. Put the test beside its source.";
	if (parts.length > limit$1 && !parts.some((part) => routes.has(part))) return `${parts.length} folders deep in its package. Four is the limit; let a parent carry less.`;
}
/** Give a folder one capability. Only the first code file of a folder reports, so
* one wrong folder is one finding. */
const folderName = {
	meta: { type: "suggestion" },
	create(context) {
		return { Program() {
			const folder = dirname(context.filename);
			const [first] = siblings(folder);
			if (first && first !== basename(context.filename)) return;
			const root = packageOf(folder)?.root;
			if (!root) return;
			const message = wrong(partsOf(relative(root, folder)));
			if (message) reportFile(context, message);
		} };
	}
};
// rules/files/folder-prefix.ts
/** Words that many sibling files share for a good reason: a protocol, and React hooks. */
const families = /* @__PURE__ */ new Set(["oauth", "use"]);
/** A folder with two files is not worth a level. */
const smallest = 3;
/** Report `preview-page.ts`, `preview-size.ts` and `preview-theme.ts`. A prefix
* that three files share is a folder that nobody made. */
const folderPrefix = {
	meta: { type: "suggestion" },
	create(context) {
		return { Program() {
			const { stem, roles } = nameOf(context.filename);
			const [prefix, ...rest] = stem.split("-");
			if (!prefix || !rest.length || families.has(prefix)) return;
			if (roles.includes("test") || roles.includes("bench")) return;
			const names = siblings(dirname(context.filename)).map((name) => nameOf(name).stem).filter((name) => name.startsWith(`${prefix}-`));
			const family = [...new Set(names)];
			if (family.length < smallest || family[0] !== stem) return;
			reportFile(context, `${family.length} files here start with "${prefix}-". Make the folder ${prefix}/ and drop the prefix.`);
		} };
	}
};
// rules/files/handler-pair.ts
/** Report `pay.handler.ts` without `pay.definition.ts`. The definition says what
* comes in and goes out, and the handler does the work. A reader who has one looks
* for the other in the same folder, under the same name. */
const handlerPair = {
	meta: { type: "suggestion" },
	create(context) {
		return { Program() {
			const { stem, roles } = nameOf(context.filename);
			if (roles[0] !== "handler") return;
			if (siblings(dirname(context.filename)).some((name) => {
				const near = nameOf(name);
				return near.stem === stem && near.roles[0] === "definition";
			})) return;
			reportFile(context, `Put ${stem}.definition.ts beside it. It says what the handler takes and gives.`);
		} };
	}
};
// rules/files/typescript.ts
/** Report a JavaScript file. Nothing checks its types. */
const typescript = {
	meta: { type: "suggestion" },
	create(context) {
		return { Program() {
			if (!isJavaScript(context.filename)) return;
			const { base, extension } = nameOf(context.filename);
			reportFile(context, `Write ${base.slice(0, -extension.length) + (extension === ".jsx" ? ".tsx" : ".ts")}. Deno, Node and Vite run TypeScript as it is.`);
		} };
	}
};
// rules/imports/bare-import.ts
/** Where a specifier says how to get a package. The manifest already does. */
const sources = /* @__PURE__ */ new Set([
	"npm:",
	"jsr:",
	"http:",
	"https:"
]);
/** Keep versions in the manifest. `npm:zod@4` in one file and `zod` in another can
* load two copies of one library. */
const bareImport = {
	meta: {
		type: "suggestion",
		fixable: "code"
	},
	create(context) {
		if (context.sourceCode.text.startsWith("#!")) return {};
		return eachImport((source) => {
			if (!source.value.includes(":")) return;
			const { scheme, name, path } = specifierOf(source.value);
			if (!sources.has(scheme)) return;
			report(context, {
				at: source,
				message: "Write the bare name. The manifest or the catalog owns the version.",
				edits: (packageOf(dirname(context.filename))?.dependencies)?.has(name) ? [{
					range: source.range,
					text: quoted(source, name + path)
				}] : void 0
			});
		});
	}
};
// rules/imports/file-extension.ts
const code = [
	".ts",
	".tsx",
	".mts",
	".js",
	".jsx",
	".mjs"
];
const endings = [...code, ...code.map((item) => `/index${item}`)];
/** Return the path without a JavaScript extension or a `/` at its end. */
function plain(path) {
	if (isJavaScript(path)) return path.slice(0, path.lastIndexOf("."));
	return path.endsWith("/") ? path.slice(0, -1) : path;
}
const isFile = (path) => statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;
/** Write the real file in a relative import: `./rows.ts`, not `./rows` or
* `./rows.js`. Deno, Node and a bundler then find the same file without a search. */
const fileExtension = {
	meta: {
		type: "suggestion",
		fixable: "code"
	},
	create(context) {
		const folder = dirname(context.filename);
		return eachImport((source) => {
			const { value } = source;
			if (!value.startsWith(".")) return;
			if (value.includes("?") || value.includes("#")) return;
			if (isFile(resolve(folder, value))) return;
			const base = plain(value);
			const ending = endings.find((item) => existsSync(resolve(folder, base) + item));
			if (!ending) return;
			const name = base + ending;
			report(context, {
				at: source,
				message: `Write the real file name: ${name}`,
				edits: [{
					range: source.range,
					text: quoted(source, name)
				}]
			});
		});
	}
};
// engine/names.ts
/** The declarations whose `id` is a new name. */
const declarations = /* @__PURE__ */ new Set([
	"ClassDeclaration",
	"ClassExpression",
	"FunctionDeclaration",
	"FunctionExpression",
	"TSDeclareFunction",
	"TSEnumDeclaration",
	"TSImportEqualsDeclaration",
	"TSInterfaceDeclaration",
	"TSModuleDeclaration",
	"TSTypeAliasDeclaration",
	"VariableDeclarator"
]);
/** Whether a name only says which part of something: `b` in `a.b` and in `{ b: 1 }`. */
function isLabel(node) {
	const around = outer(node);
	switch (around?.type) {
		case "MemberExpression": return around.property === node && !around.computed;
		case "MethodDefinition":
		case "Property":
		case "PropertyDefinition":
		case "TSAbstractMethodDefinition":
		case "TSAbstractPropertyDefinition":
		case "TSMethodSignature":
		case "TSPropertySignature": return around.key === node && !around.computed;
		case "TSQualifiedName": return around.right === node;
		case "ImportSpecifier":
		case "ExportSpecifier": return around.local !== node;
		case "BreakStatement":
		case "ContinueStatement":
		case "ExportAllDeclaration":
		case "LabeledStatement":
		case "MetaProperty":
		case "TSEnumMember":
		case "TSNamedTupleMember": return true;
		default: return false;
	}
}
/** Whether a name is new at its place. */
function isBinding(node) {
	const around = outer(node);
	switch (around?.type) {
		case "ImportSpecifier":
		case "ImportDefaultSpecifier":
		case "ImportNamespaceSpecifier":
		case "TSFunctionType":
		case "TSParameterProperty":
		case "TSTypeParameter": return true;
		case "ArrayPattern":
		case "ObjectPattern":
		case "RestElement": return isBinding(around);
		case "Property": return outer(around)?.type === "ObjectPattern" && isBinding(around);
		case "AssignmentPattern": return around.left === node && isBinding(around);
		case "CatchClause": return around.param === node;
	}
	if (!around) return false;
	if ("params" in around && Array.isArray(around.params)) {
		if (around.params.some((item) => item === node)) return around.type !== "TSTypeParameterInstantiation";
	}
	return declarations.has(around.type) && "id" in around && around.id === node;
}
const isNode = (value) => typeof value === "object" && value !== null && "type" in value;
/** Visit a node and everything below it. The two linters have different lists of
* child fields, so this reads each field. `parent` leads back up. */
function* below(node) {
	yield node;
	for (const field in node) {
		if (field === "parent" || field === "comments" || field === "tokens") continue;
		const value = node[field];
		for (const item of Array.isArray(value) ? value : [value]) if (isNode(item)) yield* below(item);
	}
}
/** Whether a node uses a name. `<ui.Button>` reads `ui`, and `<div title>` reads
* nothing. */
function isUse(node) {
	if (node.type === "Identifier") return !isLabel(node);
	if (node.type !== "JSXIdentifier") return false;
	const around = outer(node);
	return around?.type === "JSXMemberExpression" ? around.object === node : around?.type === "JSXOpeningElement";
}
/** The tree of a file is one object for all rules, and it goes away with the file. */
const files$1 = /* @__PURE__ */ new WeakMap();
function read({ sourceCode: { ast } }) {
	const known = files$1.get(ast);
	if (known) return known;
	const names = /* @__PURE__ */ new Map();
	for (const node of below(ast)) {
		if (!isUse(node)) continue;
		const list = names.get(node.name);
		if (list) list.push(node);
		else names.set(node.name, [node]);
	}
	files$1.set(ast, names);
	return names;
}
/** Return every declaration and every use of a name, in the order of the file.
*
* The first call reads the whole tree. Call it after a rule found something, so a
* file without a finding costs nothing. */
const usesOf = (context, name) => read(context).get(name) ?? [];
/** Whether the file declares a name more than once. A parameter `row` hides the
* import `row`, and this does not know where. */
const isShadowed = (context, name) => usesOf(context, name).filter(isBinding).length > 1;
// rules/imports/named-types.ts
/** Everybody reads `z.ZodType` and `React.ReactNode`. */
const conventional = /* @__PURE__ */ new Set([
	"react",
	"zod",
	"fast-check"
]);
const isSchema = (name) => isPascal(name) && name.endsWith("Schema") && name !== "Schema";
/** Return what `import { Row as Entry }` calls the thing: here and in its module. */
function namedImports(node) {
	return new Map(node.specifiers.flatMap((item) => {
		if (item.type !== "ImportSpecifier") return [];
		if (item.imported.type !== "Identifier") return [];
		return [[item.imported.name, item.local.name]];
	}));
}
/** Whether a qualified name belongs to `typeof storage.open`. */
function isAsked(node) {
	let around = outer(node);
	while (around?.type === "TSQualifiedName") around = outer(around);
	return around?.type === "TSTypeQuery";
}
/** Rewrite `storage.Store` as `Store`, with an import of its own. A type or a
* schema has a role in its name, so the namespace adds nothing. `storage.open()`
* stays. It reports a name that the file already has, because a person must choose
* the new one. */
const namedTypes = {
	meta: {
		type: "suggestion",
		fixable: "code"
	},
	create(context) {
		const { sourceCode } = context;
		const spaces = /* @__PURE__ */ new Map();
		const imports = [];
		/** Write the import for the new names, or add them to one that exists. */
		function addImport({ name: space, from, uses }, missing, values) {
			if (missing.length === 0) return [];
			const last = (values.size ? void 0 : imports.find((node) => node.importKind === "type" && node.source.value === from.source.value && node.specifiers.at(-1)?.type === "ImportSpecifier"))?.specifiers.at(-1);
			if (last) {
				const more = missing.map((name) => `, ${name}`).join("");
				return [{
					range: [last.range[1], last.range[1]],
					text: more
				}];
			}
			const listed = missing.map((name) => {
				return values.size > 0 && !values.has(name) ? `type ${name}` : name;
			}).join(", ");
			const line = `${values.size ? "import" : "import type"} { ${listed} } from ${sourceCode.getText(from.source)};`;
			if (usesOf(context, space).length === uses.length + 1) return [{
				range: from.range,
				text: line
			}];
			return [{
				range: [from.range[1], from.range[1]],
				text: `\n${line}`
			}];
		}
		function check(space) {
			const isHidden = space.uses.length > 0 && isShadowed(context, space.name);
			const uses = isHidden ? space.uses.filter(({ node }) => node.type === "TSQualifiedName") : space.uses;
			const [first] = uses;
			if (!first) return;
			const wanted = [...new Set(uses.map(({ name }) => name))].sort();
			const known = new Map(imports.filter(({ source }) => source.value === space.from.source.value).flatMap((node) => [...namedImports(node)]));
			const missing = wanted.filter((name) => !known.has(name));
			const taken = missing.filter((name) => usesOf(context, name).length > 0);
			const values = new Set(uses.filter(({ isValue }) => isValue).map(({ name }) => name));
			const isUnsure = isHidden || [...values].some((name) => known.has(name));
			if (taken.length) {
				const names = taken.join(", ");
				return report(context, {
					at: first.node,
					message: `Import ${names} by name, not through \`${space.name}\`. This file uses the name already, so choose another: \`${taken[0]} as …\`.`
				});
			}
			report(context, {
				at: first.node,
				message: `Import ${wanted.join(", ")} by name, not through \`${space.name}\`.`,
				edits: isUnsure ? void 0 : [...addImport({
					...space,
					uses
				}, missing, values), ...uses.map(({ node, name }) => ({
					range: node.range,
					text: known.get(name) ?? name
				}))]
			});
		}
		return {
			ImportDeclaration(node) {
				const [first] = node.specifiers;
				if (first?.type !== "ImportNamespaceSpecifier") imports.push(node);
				else if (!conventional.has(node.source.value)) {
					const { name } = first.local;
					spaces.set(name, {
						name,
						from: node,
						uses: []
					});
				}
			},
			TSQualifiedName(node) {
				if (node.left.type !== "Identifier") return;
				const { name } = node.right;
				const isValue = isAsked(node);
				if (isValue ? !isSchema(name) : !isPascal(name)) return;
				spaces.get(node.left.name)?.uses.push({
					name,
					node,
					isValue
				});
			},
			MemberExpression(node) {
				if (node.computed || node.object.type !== "Identifier") return;
				if (node.property.type !== "Identifier") return;
				const { name } = node.property;
				if (!isSchema(name)) return;
				spaces.get(node.object.name)?.uses.push({
					name,
					node,
					isValue: true
				});
			},
			"Program:exit": () => spaces.forEach(check)
		};
	}
};
// rules/imports/namespace-export.ts
/** The import and the export each say the name once. */
const own = 2;
/** Rewrite `import * as pool from "./pool.ts"; export { pool }` as one public
* `export * as pool from "./pool.ts"`, so the decision is visible in one line. */
const namespaceExport = {
	meta: {
		type: "suggestion",
		fixable: "code"
	},
	create(context) {
		const { sourceCode } = context;
		const spaces = /* @__PURE__ */ new Map();
		const exports = [];
		function check(node) {
			const [only, ...others] = node.specifiers;
			if (only?.local.type !== "Identifier") return;
			const from = spaces.get(only.local.name);
			if (!from) return;
			const name = sourceCode.getText(only.exported);
			const source = sourceCode.getText(from.source);
			const isAlone = others.length === 0 && usesOf(context, only.local.name).length === own;
			const [start, end] = from.range;
			const line = sourceCode.text[end] === "\n" ? end + 1 : end;
			report(context, {
				at: node,
				message: `Write export * as ${name} from ${source}. It shows that the whole module becomes public.`,
				edits: isAlone ? [{
					range: [start, line],
					text: ""
				}, {
					range: node.range,
					text: `export * as ${name} from ${source};`
				}] : void 0
			});
		}
		return {
			ImportDeclaration(node) {
				const [first] = node.specifiers;
				if (first?.type !== "ImportNamespaceSpecifier") return;
				spaces.set(first.local.name, node);
			},
			ExportNamedDeclaration(node) {
				if (!node.source) exports.push(node);
			},
			"Program:exit": () => exports.forEach(check)
		};
	}
};
// rules/imports/no-skill-import.ts
const agents = /* @__PURE__ */ new Set([".agents", ".claude"]);
/** Keep application imports independent of an agent's local installation. */
const noSkillImport = {
	meta: { type: "problem" },
	create(context) {
		return eachImport((source) => {
			const parts = partsOf(source.value);
			if (!parts.some((part, index) => agents.has(part) && parts[index + 1] === "skills")) return;
			report(context, {
				at: source,
				message: "Use a declared project dependency instead of importing from an installed skill."
			});
		});
	}
};
// rules/imports/package-import.ts
/** Rewrite a relative path into another package as that package's import name. */
const packageImport = {
	meta: {
		type: "suggestion",
		fixable: "code"
	},
	create(context) {
		const folder = dirname(context.filename);
		return eachImport((source) => {
			if (!source.value.startsWith(".")) return;
			const path = resolve(folder, source.value);
			const to = packageOf(dirname(path));
			const from = packageOf(folder);
			if (!to?.name || !from || to === from) return;
			if (from.root.startsWith(to.root + sep)) return;
			const name = to.exported.get(path);
			report(context, {
				at: source,
				message: name ? `Import the package by its name: ${name}` : `${to.name} does not export this file. Export it there, or import what it exports.`,
				edits: name ? [{
					range: source.range,
					text: quoted(source, name)
				}] : void 0
			});
		});
	}
};
// rules/imports/package-url.ts
/** Report `new URL("../../other/file", import.meta.url)` when it leaves the package. */
const packageUrl = {
	meta: { type: "problem" },
	create(context) {
		return { NewExpression(node) {
			if (pathOf(node.callee) !== "URL") return;
			const [path, base] = node.arguments;
			const value = stringOf(path);
			if (!value?.startsWith(".")) return;
			if (pathOf(base) !== "import.meta.url") return;
			const folder = dirname(context.filename);
			const from = packageOf(folder);
			const target = resolve(folder, value);
			if (!from || `${from.root}${sep}`.startsWith(target + sep)) return;
			if (packageOf(target) === from) return;
			report(context, {
				at: node,
				message: "This path leaves the package. Import what you need from the package that owns the file."
			});
		} };
	}
};
// rules/imports/root-import.ts
/** Rewrite `../resources/rows.ts` as `#/resources/rows.ts` inside a package. The
* reader sees where the file is, and it can move without a change to its imports.
* The manifest names the root: `#/*`, or `#src/*` for Bun, which does not read `#/`.
* Without such a name, one step up may stay. */
const rootImport = {
	meta: {
		type: "suggestion",
		fixable: "code"
	},
	create(context) {
		const folder = dirname(context.filename);
		return eachImport((source) => {
			if (!source.value.startsWith("../")) return;
			const from = packageOf(folder);
			const path = resolve(folder, source.value);
			if (!from || packageOf(dirname(path)) !== from) return;
			const name = shortName$1(from, path);
			if (name) return report(context, {
				at: source,
				message: `Import it from the package root: ${name}`,
				edits: [{
					range: source.range,
					text: quoted(source, name)
				}]
			});
			if (!source.value.startsWith("../../")) return;
			const rest = relative(from.root, path).replaceAll("\\", "/");
			report(context, {
				at: source,
				message: `Map "#/*" to "./*" in the imports of ${from.name || "this package"}, and import #/${rest}.`
			});
		});
	}
};
// project/width.ts
/** Read the line width of the project's formatter, so a repair never fights it.
* @module
*/
const files = [
	"deno.json",
	"deno.jsonc",
	".oxfmtrc.json",
	".oxfmtrc.jsonc"
];
const widths = /* @__PURE__ */ new Map();
/** Return the width for a folder. A project without a width has 80, the default of
* `deno fmt`. */
function widthOf(folder) {
	const known = widths.get(folder);
	if (known) return known;
	const own = files.map((name) => readFields(join$1(folder, name))).map((config) => fields(config.fmt).lineWidth ?? config.printWidth).find((value) => typeof value === "number");
	const parent = dirname(folder);
	const width = own ?? (parent === folder ? 80 : widthOf(parent));
	widths.set(folder, width);
	return width;
}
// rules/layout/fits.ts
/** Longer than this is hard to read, whatever the formatter allows. */
const longest = 100;
/** Whether text spans more than one line. */
const isTall = (text) => text.includes("\n");
/** Whether flat text fits on its line, with what is before and after the place. A
* tab counts as four. */
function fits(context, { range }, flat) {
	const { text } = context.sourceCode;
	const [start, end] = range;
	const before = text.slice(text.lastIndexOf("\n", start - 1) + 1, start).replaceAll("	", "    ");
	const stop = text.indexOf("\n", end);
	const after = text.slice(end, stop < 0 ? text.length : stop).trimEnd();
	return before.length + flat.length + after.length <= Math.min(widthOf(dirname(context.filename)), longest);
}
// rules/layout/compact.ts
/** How many values a reader takes in at once. */
const most = {
	call: 5,
	array: 3,
	object: 2
};
/** Whether a reader takes in a value without stopping. */
function isSimple(node) {
	switch (node?.type) {
		case "Identifier":
		case "Literal":
		case "ThisExpression": return true;
		case "MemberExpression": return !node.computed && isSimple(node.object);
		case "UnaryExpression":
		case "SpreadElement": return isSimple(node.argument);
		case "Property": return !node.computed && !node.method && isSimple(node.value);
		default: return false;
	}
}
/** Whether an object is the last argument of a call. The call decides about it. */
function isLastArgument(node) {
	const { parent } = node;
	return (parent.type === "CallExpression" || parent.type === "NewExpression") && parent.arguments.at(-1) === node;
}
/** Put a short call, object, array, import or signature on one line. A list stays
* tall when it has a comment, a nested group, or more values than a reader takes in
* at once: five in a call, three in an array, two in an object of its own. */
const compact = {
	meta: {
		type: "layout",
		fixable: "code"
	},
	create(context) {
		const { sourceCode } = context;
		const textOf = (node) => node.type === "SpreadElement" ? `...${sourceCode.getText(node.argument)}` : sourceCode.getText(node);
		/** Whether a break is worth a look. A comment needs its own line. */
		const isOpen = (node) => isTall(sourceCode.getText(node)) && sourceCode.getCommentsInside(node).length === 0;
		function offer(node, flat, message) {
			if (isTall(flat) || !fits(context, node, flat)) return;
			report(context, {
				at: node,
				message,
				edits: [{
					range: node.range,
					text: flat
				}]
			});
		}
		function group(node, parts, [open, close]) {
			if (!isOpen(node)) return;
			offer(node, `${open}${parts.map(textOf).join(", ")}${close}`, "Write this on one line. It is short enough to read at once.");
		}
		const object = (node) => group(node, node.properties, ["{ ", " }"]);
		function call(node) {
			const last = node.arguments.at(-1);
			if (last?.type !== "ObjectExpression") return;
			const { properties } = last;
			if (properties.length === 0 || properties.length > most.call) return;
			if (properties.every(isSimple)) object(last);
		}
		function list(node, start, items) {
			if (!node.source || !items.length || !isOpen(node)) return;
			if (node.attributes?.length) return;
			const end = sourceCode.getText(node).endsWith(";") ? ";" : "";
			offer(node, `${start}{ ${items.map(textOf).join(", ")} } from ${textOf(node.source)}${end}`, "Write this import on one line. It fits.");
		}
		return {
			ImportDeclaration(node) {
				const kind = node.importKind === "type" ? "import type " : "import ";
				const main = node.specifiers.find(({ type }) => type === "ImportDefaultSpecifier");
				list(node, main ? `${kind}${textOf(main)}, ` : kind, node.specifiers.filter(({ type }) => type === "ImportSpecifier"));
			},
			ExportNamedDeclaration(node) {
				list(node, node.exportKind === "type" ? "export type " : "export ", node.specifiers);
			},
			CallExpression: call,
			NewExpression: call,
			ObjectExpression(node) {
				const { length } = node.properties;
				if (length === 0 || length > most.object || isLastArgument(node)) return;
				if (node.properties.every(isSimple)) object(node);
			},
			ArrayExpression(node) {
				const items = node.elements.filter((item) => item !== null);
				if (items.length === 0 || items.length > most.array) return;
				if (items.length !== node.elements.length) return;
				if (items.every(isSimple)) group(node, items, ["[", "]"]);
			}
		};
	}
};
// rules/layout/guard.ts
/** Exits that say everything in one line. */
const exits = /* @__PURE__ */ new Set([
	"ReturnStatement",
	"ThrowStatement",
	"ContinueStatement",
	"BreakStatement"
]);
/** Write `if (signal.aborted) return;` without braces. A branch that does more than
* leave keeps them. */
const guard = {
	meta: {
		type: "layout",
		fixable: "code"
	},
	create(context) {
		const { sourceCode } = context;
		return { IfStatement(node) {
			const { consequent, alternate, parent } = node;
			if (alternate || parent.type === "IfStatement") return;
			if (consequent.type !== "BlockStatement") return;
			const [only, ...more] = consequent.body;
			if (!only || more.length || !exits.has(only.type)) return;
			if (sourceCode.getCommentsInside(consequent).length) return;
			const text = sourceCode.getText(only);
			const exit = text.endsWith(";") ? text : `${text};`;
			const head = sourceCode.text.slice(node.range[0], consequent.range[0]);
			if (isTall(exit) || isTall(head)) return;
			if (!fits(context, consequent, exit)) return;
			report(context, {
				at: consequent,
				message: "Write this guard on one line, without braces.",
				edits: [{
					range: consequent.range,
					text: exit
				}]
			});
		} };
	}
};
// rules/layout/member-access.ts
const keyword = "public";
/** With one of these in front, a line can join the line above it. */
const joins = /* @__PURE__ */ new Set([
	"[",
	"(",
	"*"
]);
const skipSpace = (text, start) => {
	let at = start;
	while (at < text.length && text.charCodeAt(at) <= 32) at++;
	return at;
};
/** Return the edit that removes `public`. It stands after the decorators, and before
* every other word. A comment in that place needs a person. */
function removal({ sourceCode }, node) {
	const { text } = sourceCode;
	const after = node.decorators.at(-1)?.range[1] ?? node.range[0];
	const start = skipSpace(text, after);
	if (!text.startsWith(keyword, start)) return;
	const end = skipSpace(text, start + 6);
	if (joins.has(text[end] ?? "") || text[end] === "/") return;
	return [{
		range: [start, end],
		text: ""
	}];
}
/** Remove `public`, which is the default, and report `private`, which stops nobody
* when the program runs. `#name` does. */
const memberAccess = {
	meta: {
		type: "suggestion",
		fixable: "code"
	},
	create(context) {
		function check(node) {
			if (node.accessibility === "public") report(context, {
				at: node,
				message: "Leave out public. It is the default.",
				edits: removal(context, node)
			});
			else if (node.accessibility === "private" && keyOf(node) !== "constructor") report(context, {
				at: node.key,
				message: "Use #name. The keyword private is gone when the program runs."
			});
		}
		return {
			MethodDefinition: check,
			PropertyDefinition: check,
			TSParameterProperty: (node) => report(context, {
				at: node,
				message: "Declare the field in the class, and set it in the constructor. Node does not run a parameter property."
			})
		};
	}
};
// rules/layout/plain-ternary.ts
const arithmetic = /* @__PURE__ */ new Set([
	"+",
	"-",
	"*",
	"/",
	"%"
]);
/** Whether a node names a value directly: `event`, `event.owner`, `rows[0]`, `"open"`. */
function isOperand(node) {
	switch (node?.type) {
		case "Identifier":
		case "Literal":
		case "ThisExpression": return true;
		case "TemplateLiteral": return node.expressions.every(isOperand);
		case "ChainExpression":
		case "TSNonNullExpression":
		case "TSAsExpression": return isOperand(node.expression);
		case "UnaryExpression": return isOperand(node.argument);
		case "MemberExpression": return isOperand(node.object) && (!node.computed || isOperand(node.property));
		case "BinaryExpression": return arithmetic.has(node.operator) && isOperand(node.left) && isOperand(node.right);
		case "CallExpression": return isOperand(node.callee) && node.arguments.every(isOperand);
		default: return false;
	}
}
/** Whether a condition asks one thing. */
function isPlain(test) {
	if (isOperand(test)) return true;
	return test.type === "BinaryExpression" && isOperand(test.left) && isOperand(test.right);
}
/** Report a ternary that a reader must work out. The condition asks one thing, so
* its answer is clear at once, and no answer is another ternary. Give a longer
* condition a name, or write `if` or `switch`. */
const plainTernary = {
	meta: { type: "suggestion" },
	create(context) {
		return { ConditionalExpression({ test, consequent, alternate }) {
			const nested = [
				test,
				consequent,
				alternate
			].find(({ type }) => type === "ConditionalExpression");
			if (nested) return report(context, {
				at: nested,
				message: "One ternary inside another is hard to follow. Write `if` or `switch`."
			});
			if (isPlain(test)) return;
			report(context, {
				at: test,
				message: "Ask one thing before the `?`. Give this condition a name, or write `if`."
			});
		} };
	}
};
// rules/modules/delay.ts
/** Report `new Promise((resolve) => setTimeout(resolve, 10))`. It cannot be stopped. */
const delay = {
	meta: { type: "suggestion" },
	create(context) {
		return { NewExpression(node) {
			if (pathOf(node.callee) !== "Promise") return;
			const [run] = node.arguments;
			const step = onlyStep(run);
			if (step?.type !== "CallExpression") return;
			if (pathOf(step.callee) !== "setTimeout") return;
			if (!run || !("params" in run)) return;
			const [resolve] = run.params;
			const name = resolve?.type === "Identifier" ? resolve.name : void 0;
			if (!name || pathOf(step.arguments[0]) !== name) return;
			report(context, {
				at: node,
				message: "Use a wait that takes a signal, such as setTimeout from node:timers/promises or delay from @okikio/context. It stops when its work stops."
			});
		} };
	}
};
// rules/modules/inert-module.ts
/** Folders and names of files that start work on purpose: a program, a script, a config. */
const programs = {
	folders: /* @__PURE__ */ new Set([
		".mise",
		"bin",
		"cli",
		"clis",
		"examples",
		"hosts",
		"scripts",
		"tools"
	]),
	names: /* @__PURE__ */ new Set([
		"cli",
		"main",
		"server",
		"worker"
	]),
	roles: /* @__PURE__ */ new Set(["config", "worker"])
};
function isProgram(path) {
	const { stem, roles } = nameOf(path);
	if (roles.length === 0 && programs.names.has(stem)) return true;
	if (programs.roles.has(roles.at(-1) ?? "")) return true;
	return partsOf(path).slice(0, -1).some((part) => programs.folders.has(part));
}
/** Calls that reach outside the program. */
const calls = /* @__PURE__ */ new Set(["fetch", "setInterval"]);
/** The start of each name in `Deno` that reads, writes, connects or asks. */
const deno = [
	"Command",
	"connect",
	"env",
	"listen",
	"open",
	"read",
	"serve",
	"stat",
	"write"
].map((name) => `Deno.${name}`);
const classes$1 = /* @__PURE__ */ new Set([
	"BroadcastChannel",
	"EventSource",
	"WebSocket",
	"Worker"
]);
const isEffect = (path) => calls.has(path) || path.startsWith("process.env.") || deno.some((name) => path.startsWith(name));
/** Keep a module inert: importing it must not read a setting, open a connection or
* start a timer. The program that needs the work starts it, and can stop it. */
const inertModule = {
	meta: { type: "problem" },
	create(context) {
		const { filename, sourceCode } = context;
		if (isSupport(filename) || isProgram(filename)) return {};
		if (sourceCode.text.startsWith("#!")) return {};
		/** How many functions and fields are around the node. Their code runs later. */
		let depth = 0;
		/** Whether the file asks if it is the program. */
		let isMain = false;
		const found = [];
		const enter = () => void depth++;
		const leave = () => void depth--;
		const add = (at, path) => void found.push({
			at,
			message: `Importing this module runs ${path}. Move it into the operation, or into the program that owns it.`
		});
		return {
			FunctionDeclaration: enter,
			"FunctionDeclaration:exit": leave,
			FunctionExpression: enter,
			"FunctionExpression:exit": leave,
			ArrowFunctionExpression: enter,
			"ArrowFunctionExpression:exit": leave,
			PropertyDefinition: enter,
			"PropertyDefinition:exit": leave,
			CallExpression(node) {
				if (depth > 0) return;
				const path = pathOf(node.callee);
				if (path && isEffect(path)) add(node, path);
			},
			MemberExpression(node) {
				if (isMain || node.property.type !== "Identifier") return;
				const { name } = node.property;
				if (name === "main") isMain = pathOf(node) === "import.meta.main";
				if (name !== "env" || depth > 0) return;
				if (pathOf(node) === "process.env") add(node, "process.env");
			},
			NewExpression(node) {
				if (depth > 0) return;
				const name = pathOf(node.callee);
				if (!name || !classes$1.has(name)) return;
				found.push({
					at: node,
					message: `Importing this module starts a ${name}. Let the caller create it, and close it.`
				});
			},
			"Program:exit"() {
				if (!isMain) found.forEach((problem) => report(context, problem));
			}
		};
	}
};
// rules/modules/no-enum.ts
/** Report an `enum`. It adds code that no type checker can remove, and a value from
* JSON does not fit it. An object with `as const` gives the names and the type. */
const noEnum = {
	meta: { type: "suggestion" },
	create(context) {
		return { TSEnumDeclaration(node) {
			report(context, {
				at: node,
				message: "Use an object with `as const`, and `(typeof Name)[keyof typeof Name]` for its type."
			});
		} };
	}
};
// rules/modules/no-program.ts
/** Packages whose purpose is to start another program. */
const starters = /* @__PURE__ */ new Set([
	"@david/dax",
	"child_process",
	"cross-spawn",
	"dax",
	"execa",
	"tinyexec",
	"zx"
]);
/** Report code that starts another program. A library call has types, errors and
* cancellation; a command line has text. A task starts programs. */
const noProgram = {
	meta: { type: "suggestion" },
	create(context) {
		const add = (at) => report(context, {
			at,
			message: "TypeScript does not start programs. Call the library, or let a Mise task run the command."
		});
		return {
			ImportDeclaration({ source }) {
				if (starters.has(specifierOf(source.value).name)) add(source);
			},
			MemberExpression(node) {
				const { property } = node;
				if (property.type !== "Identifier" || property.name !== "Command") return;
				if (pathOf(node) === "Deno.Command") add(node);
			}
		};
	}
};
// rules/names/exact-name.ts
/** Roles that hide what the thing is. */
const roles$1 = [
	"Manager",
	"Helper",
	"Helpers",
	"Util",
	"Utils",
	"Processor",
	"Thing",
	"Stuff",
	"Misc"
];
/** Shortened names that make the reader look up. */
const short = /* @__PURE__ */ new Set([
	"arr",
	"cb",
	"foo",
	"obj",
	"res",
	"resp",
	"str",
	"stuff",
	"thing",
	"tmp",
	"tx",
	"txn",
	"val"
]);
/** Whether a type has the old mark of an interface: `IUser`. `IPAddress` has not. */
function isMarked(name) {
	const [first = ""] = wordsOf(name.slice(1));
	const isWord = first.length > 1 && isPascal(first) && !isUpper(first);
	return name.startsWith(`I${first}`) && isWord;
}
/** Return the name without a number at its end: `res2` is `res` again. */
function withoutNumber(name) {
	let end = name.length;
	while (end > 0 && Number.isInteger(Number(name[end - 1]))) end--;
	return name.slice(0, end);
}
/** Report a name that needs its implementation to be understood. A verb such as
* `run` is fine: the module that exports it is its namespace, as in `workflow.run`. */
const exactName = {
	meta: { type: "suggestion" },
	create(context) {
		const add = (at, message) => report(context, {
			at,
			message
		});
		function type({ id }) {
			if (id?.type !== "Identifier") return;
			const role = roles$1.find((item) => id.name.endsWith(item));
			if (role) add(id, `Name the concrete thing. "${role}" does not say what it owns or does.`);
			else if (isMarked(id.name)) add(id, `Leave out the "I". The reader sees that it is a type.`);
		}
		function local(node) {
			if (node.type !== "Identifier") return;
			if (!short.has(withoutNumber(node.name))) return;
			add(node, `Write what "${node.name}" holds.`);
		}
		const parameters = ({ params }) => params.forEach(local);
		return {
			ClassDeclaration: type,
			TSInterfaceDeclaration: type,
			TSTypeAliasDeclaration: type,
			VariableDeclarator: ({ id }) => local(id),
			ArrowFunctionExpression: parameters,
			FunctionDeclaration: parameters,
			FunctionExpression: parameters
		};
	}
};
// rules/names/name-case.ts
/** Methods that read or build something: `load`, `loadSync`, `loadAsync`. */
const work = new Set([
	"connect",
	"create",
	"get",
	"load",
	"open",
	"parse",
	"read"
].flatMap((verb) => [
	verb,
	`${verb}Sync`,
	`${verb}Async`
]));
/** Whether a value is the result of work, so it is no fixed constant. */
function isResult(node) {
	if (node?.type === "AwaitExpression") return true;
	if (node?.type === "ArrowFunctionExpression") return true;
	if (node?.type !== "CallExpression") return false;
	return node.callee.type === "MemberExpression" && work.has(lastName(pathOf(node.callee)) ?? "");
}
/** Keep one case for each kind of name: `camelCase` for values, `PascalCase` for
* types and schemas, and `UPPER_CASE` only for a fixed constant. */
const nameCase = {
	meta: { type: "suggestion" },
	create(context) {
		function value(id) {
			if (id?.type !== "Identifier" || !isSnake(id.name)) return;
			report(context, {
				at: id,
				message: "Use camelCase. Keep the spelling of an outside format at the place that reads it."
			});
		}
		function type({ id }) {
			if (id?.type !== "Identifier" || isPascal(id.name)) return;
			report(context, {
				at: id,
				message: "Use PascalCase for a type."
			});
		}
		return {
			ClassDeclaration: type,
			TSInterfaceDeclaration: type,
			TSTypeAliasDeclaration: type,
			FunctionDeclaration: ({ id }) => value(id),
			VariableDeclarator({ id, init }) {
				value(id);
				if (id.type !== "Identifier" || !isUpper(id.name)) return;
				if (!id.name.slice(1, -1).includes("_") || !isResult(init)) return;
				report(context, {
					at: id,
					message: "Use camelCase. UPPER_CASE says that the value is a fixed constant."
				});
			}
		};
	}
};
// rules/names/schema-name.ts
/** Functions of Zod that build a schema. */
const builders = /* @__PURE__ */ new Set([
	"array",
	"codec",
	"custom",
	"discriminatedUnion",
	"email",
	"enum",
	"int",
	"iso",
	"lazy",
	"literal",
	"looseObject",
	"map",
	"number",
	"object",
	"record",
	"set",
	"strictObject",
	"string",
	"templateLiteral",
	"tuple",
	"union",
	"url",
	"uuid",
	"xor"
]);
/** Methods that end a schema and give a value. */
const parsers = /* @__PURE__ */ new Set([
	"parse",
	"parseAsync",
	"safeParse",
	"safeParseAsync"
]);
/** Types of Zod that read a schema. */
const readers = /* @__PURE__ */ new Set([
	"infer",
	"input",
	"output"
]);
const typeRoles = [
	"Type",
	"Input",
	"Output"
];
/** Return the names of a chain from its start: `z.string().min(1)` gives `z`,
* `string` and `min`. A function inside the chain has its own names. */
function chainOf(node) {
	switch (node?.type) {
		case "Identifier": return [node.name];
		case "CallExpression": return chainOf(node.callee);
		case "MemberExpression":
			if (node.property.type !== "Identifier") return [];
			return [...chainOf(node.object), node.property.name];
		default: return [];
	}
}
/** Return the builder of a schema, or nothing for another value. */
function builderOf(node, zod) {
	const [start, builder, ...rest] = chainOf(node);
	if (start !== zod || !builder || !builders.has(builder)) return;
	if (rest.some((name) => parsers.has(name))) return;
	return builder;
}
/** Name a Zod schema `…Schema` and the type that comes from it `…Type`, so both
* have one owner and an import shows its role. Report an interface that writes the
* shape of a schema a second time. */
const schemaName = {
	meta: { type: "suggestion" },
	create(context) {
		/** What this file calls Zod. */
		let zod = "";
		const shapes = [];
		const schemas = /* @__PURE__ */ new Set();
		return {
			ImportDeclaration({ source, specifiers }) {
				if (specifierOf(source.value).name !== "zod") return;
				zod = specifiers.find(({ local }) => local.name === "z")?.local.name ?? specifiers[0]?.local.name ?? "";
			},
			TSInterfaceDeclaration: ({ id }) => void shapes.push(id),
			VariableDeclarator({ id, init }) {
				if (!zod || id.type !== "Identifier" || !init) return;
				if (id.name.endsWith("Schema")) {
					if (!id.typeAnnotation) schemas.add(id.name.slice(0, -6));
					return;
				}
				const builder = builderOf(init, zod);
				if (!builder) return;
				if (builder === "codec" && id.name.endsWith("Codec")) return;
				report(context, {
					at: id,
					message: "End the name of a schema with Schema, in PascalCase."
				});
			},
			TSTypeAliasDeclaration({ id, typeAnnotation: type }) {
				if (!zod || type.type !== "TSTypeReference") return;
				const { typeName, typeArguments } = type;
				if (typeName.type !== "TSQualifiedName") return;
				if (typeName.left.type !== "Identifier") return;
				if (typeName.left.name !== zod) return;
				if (!readers.has(typeName.right.name)) return;
				const [query] = typeArguments?.params ?? [];
				if (query?.type !== "TSTypeQuery") return;
				if (query.exprName.type !== "Identifier") return;
				if (typeRoles.some((role) => id.name.endsWith(role))) return;
				report(context, {
					at: id,
					message: "End the type of a schema with Type."
				});
			},
			"Program:exit"() {
				if (!zod) return;
				for (const id of shapes) {
					const { name } = id;
					const shape = name.endsWith("Type") ? name.slice(0, -4) : name;
					if (!schemas.has(shape)) continue;
					report(context, {
						at: id,
						message: "The schema already has this shape. Write z.infer<typeof …Schema>, so the two cannot differ."
					});
				}
			}
		};
	}
};
// rules/names/short-name.ts
const limit = 4;
/** A role at the end of a name is free. */
const roles = /* @__PURE__ */ new Set([
	"Schema",
	"Type",
	"Error",
	"Options"
]);
/** Products with a capital inside. Each one is one word. */
const products = /* @__PURE__ */ new Set([
	"ClickHouse",
	"GitHub",
	"JavaScript",
	"LogTape",
	"OpenApi",
	"OpenTelemetry",
	"PostHog",
	"TypeScript"
]);
/** Count the words of a name. An acronym is one word too. */
function count(name) {
	const words = wordsOf(name);
	if (words.length > 1 && roles.has(words.at(-1) ?? "")) words.pop();
	return words.filter((word, index) => !products.has(`${words[index - 1]}${word}`)).length;
}
/** Report an exported name of more than four words. One is best, and three is the
* point to look again. The package, the file and the namespace already tell the
* rest: `storage.open`, not `openStorageDatabase`. */
const shortName = {
	meta: { type: "suggestion" },
	create(context) {
		function check(id) {
			if (id?.type !== "Identifier" || isUpper(id.name)) return;
			const words = count(id.name);
			if (words <= limit) return;
			report(context, {
				at: id,
				message: `${words} words. Let the file and the import namespace carry the context, or split the responsibility.`
			});
		}
		const own = (node) => {
			if (isExported(node)) check(node.id);
		};
		return {
			FunctionDeclaration: own,
			ClassDeclaration: own,
			TSInterfaceDeclaration: own,
			TSTypeAliasDeclaration: own,
			VariableDeclaration(node) {
				if (isExported(node)) node.declarations.forEach(({ id }) => check(id));
			}
		};
	}
};
// rules/tests/benchmark-only.ts
/** Packages whose only purpose is to check a result. */
const checkers = /* @__PURE__ */ new Set([
	"@std/assert",
	"@std/expect",
	"@std/testing",
	"assert",
	"bun:test",
	"chai",
	"expect",
	"test"
]);
const checks = /* @__PURE__ */ new Set(["assert", "expect"]);
/** Whether the options say what happens to an error, or come from another place. */
const saysThrow = ({ properties }) => properties.some((item) => item.type === "SpreadElement" || keyOf(item) === "throw");
/** Keep a benchmark to measuring. A check in it is a test that no test command
* runs, and it changes the code that V8 measures. */
const benchmarkOnly = {
	meta: {
		type: "problem",
		fixable: "code"
	},
	create(context) {
		if (!isBenchmark(context.filename)) return {};
		let isMitata = false;
		const add = (at) => report(context, {
			at,
			message: "A benchmark only measures. Check the result in a test of the same operation, and give the benchmark no check mode."
		});
		return {
			ImportDeclaration(node) {
				const { value } = node.source;
				if (checkers.has(value) || checkers.has(specifierOf(value).name)) add(node);
				else if (value === "mitata") isMitata = node.specifiers.some(({ local }) => local.name === "run");
				else if (value === "vitest") node.specifiers.filter((item) => item.type === "ImportSpecifier" && item.imported.type === "Identifier" && checks.has(item.imported.name)).forEach(add);
			},
			Literal(node) {
				if (node.value === "--check") add(node);
			},
			MemberExpression(node) {
				if (pathOf(node) !== "Deno.bench") return;
				report(context, {
					at: node,
					message: "Use bench from mitata. The same file then runs on Deno, Node and Bun."
				});
			},
			CallExpression(node) {
				if (!isMitata || pathOf(node.callee) !== "run") return;
				const [options] = node.arguments;
				if (options && options.type !== "ObjectExpression") return;
				if (options && saysThrow(options)) return;
				const place = options ? options.range[0] + 1 : node.range[1] - 1;
				const comma = options?.properties.length ? "," : " ";
				const text = options ? ` throw: true${comma}` : "{ throw: true }";
				report(context, {
					at: node,
					message: "Write run({ throw: true }). Without it, a benchmark that fails exits with 0.",
					edits: [{
						range: [place, place],
						text
					}]
				});
			}
		};
	}
};
// rules/tests/blind-equal.ts
/** Checks that compare the fields of two values. */
const equals = /* @__PURE__ */ new Set([
	"toContainEqual",
	"toEqual",
	"toMatchObject",
	"toStrictEqual"
]);
/** Classes whose values have no field that a program can list. */
const classes = /* @__PURE__ */ new Set([
	"Blob",
	"File",
	"Request",
	"Response"
]);
/** Whether a path makes a value of `Temporal`: `from`, `instant`, `plainDateISO`. */
function isTemporal(path) {
	if (!path?.startsWith("Temporal.")) return false;
	const name = lastName(path) ?? "";
	return name === "from" || name === "instant" || name.endsWith("ISO");
}
/** Whether a value has a part that looks like an empty object. `String(date)` reads
* the date, so what a call takes does not count. */
function isBlind(node) {
	switch (node?.type) {
		case "ArrayExpression": return node.elements.some(isBlind);
		case "ObjectExpression": return node.properties.some(isBlind);
		case "Property": return isBlind(node.value);
		case "CallExpression": return isTemporal(pathOf(node.callee));
		case "NewExpression": return classes.has(pathOf(node.callee) ?? "");
		case "MemberExpression": return node.property.type === "Identifier" && node.property.name === "buffer" && node.object.type === "NewExpression" && pathOf(node.object.callee) === "Uint8Array";
		default: return false;
	}
}
/** Report `expect(date).toEqual(Temporal.PlainDate.from("2026-01-01"))`. It passes
* for every date, because the values have no field that a program can list. */
const blindEqual = {
	meta: { type: "problem" },
	create(context) {
		let isStd = false;
		/** The file can teach `expect` how to compare them. */
		let isTaught = false;
		const found = [];
		return {
			ImportDeclaration({ source }) {
				if (specifierOf(source.value).name === "@std/expect") isStd = true;
			},
			CallExpression({ callee, arguments: values }) {
				if (!isStd || callee.type !== "MemberExpression") return;
				if (callee.property.type !== "Identifier") return;
				const { name } = callee.property;
				if (name === "addEqualityTesters") isTaught = true;
				if (equals.has(name) && values.some(isBlind)) found.push(callee.property);
			},
			"Program:exit"() {
				if (isTaught) return;
				for (const at of found) report(context, {
					at,
					message: "This passes for different values. Compare their text, such as String(date), or their fields."
				});
			}
		};
	}
};
// rules/tests/kept-result.ts
/** Whether the benchmark says what happens to its result. */
const isKept = (body) => body.type === "UnaryExpression" && body.operator === "void" || body.type === "CallExpression" && pathOf(body.callee) === "do_not_optimize";
/** Use the result of a synchronous benchmark. Mitata calls the function and drops
* what it returns, so V8 may remove the whole call and report half a nanosecond. */
const keptResult = {
	meta: { type: "problem" },
	create(context) {
		if (!isBenchmark(context.filename)) return {};
		let isMitata = false;
		/** Mitata awaits a promise, so a call of an async function of this file is fine. */
		const promised = /* @__PURE__ */ new Set();
		const dropped = [];
		function check(node) {
			if (!isMitata || node?.type !== "ArrowFunctionExpression") return;
			if (node.async || node.body.type === "BlockStatement") return;
			if (!isKept(node.body)) dropped.push(node.body);
		}
		return {
			ImportDeclaration({ source }) {
				if (source.value === "mitata") isMitata = true;
			},
			FunctionDeclaration({ async, id }) {
				if (async && id) promised.add(id.name);
			},
			VariableDeclarator({ id, init }) {
				if (id.type !== "Identifier" || !init) return;
				if ("async" in init && init.async) promised.add(id.name);
			},
			CallExpression({ callee, arguments: values }) {
				if (pathOf(callee) === "bench") check(values.at(-1));
			},
			YieldExpression({ argument }) {
				if (argument?.type !== "ObjectExpression") return check(argument);
				for (const item of argument.properties) if (item.type === "Property" && keyOf(item) === "bench") check(item.value);
			},
			"Program:exit"() {
				for (const node of dropped) {
					if (node.type === "CallExpression" && promised.has(pathOf(node.callee) ?? "")) continue;
					report(context, {
						at: node,
						message: "Mitata drops this result, so V8 can remove the work. Write do_not_optimize(…), or async () => await … for a promise."
					});
				}
			}
		};
	}
};
// rules/tests/portable-test.ts
/** Hooks and calls that `@std/testing/bdd` and `node:test` spell the same. */
const shared = /* @__PURE__ */ new Set([
	"afterEach",
	"beforeEach",
	"describe",
	"it",
	"test"
]);
const runners = /* @__PURE__ */ new Set(["bun:test", "@jest/globals"]);
const focused = /* @__PURE__ */ new Set([
	"Deno.test.only",
	"describe.only",
	"it.only",
	"suite.only",
	"test.only"
]);
/** Whether every name of an import has the same meaning in `node:test`. */
const isShared = ({ specifiers }) => specifiers.every((item) => item.type === "ImportSpecifier" && item.imported.type === "Identifier" && shared.has(item.imported.name));
/** Return the edit that imports `test`, and nothing when the file has it. */
function addTest(body) {
	const known = body.find((node) => node.type === "ImportDeclaration" && node.source.value === "node:test" && node.specifiers.at(-1)?.type === "ImportSpecifier");
	const last = known?.type === "ImportDeclaration" && known.specifiers.at(-1);
	if (last) return [{
		range: [last.range[1], last.range[1]],
		text: ", test"
	}];
	const start = body[0]?.range[0] ?? 0;
	return [{
		range: [start, start],
		text: "import { test } from \"node:test\";\n"
	}];
}
/** Write a test with `node:test` and `@std/expect`, so Deno, Node and Bun run the
* same file. */
const portableTest = {
	meta: {
		type: "suggestion",
		fixable: "code"
	},
	create(context) {
		if (!isTest(context.filename)) return {};
		const calls = [];
		let isImported = false;
		/** Report each call that needs a person, and all the others as one problem. They
		* share one import, and Oxlint repairs a file only once in a run. */
		function replaceAll() {
			const message = "Use test from node:test, so that every runtime can run it.";
			const isFree = isImported || usesOf(context, "test").length === 0;
			const isSafe = (node) => isFree && node.arguments.length === 2;
			const safe = calls.filter(isSafe).map(({ callee }) => callee);
			for (const node of calls) if (!isSafe(node)) report(context, {
				at: node.callee,
				message
			});
			const [first] = safe;
			if (!first) return;
			report(context, {
				at: first,
				message,
				edits: [...isImported ? [] : addTest(context.sourceCode.ast.body), ...safe.map(({ range }) => ({
					range,
					text: "test"
				}))]
			});
		}
		return {
			ImportDeclaration(node) {
				const { source, specifiers } = node;
				const { name, path } = specifierOf(source.value);
				if (source.value === "node:test") isImported ||= specifiers.some(({ local }) => local.name === "test");
				else if (name === "@std/testing" && path === "/bdd") report(context, {
					at: source,
					message: "Import describe and it from node:test. beforeAll is before there, and afterAll is after.",
					edits: isShared(node) ? [{
						range: source.range,
						text: quoted(source, "node:test")
					}] : void 0
				});
				else if (runners.has(source.value)) report(context, {
					at: source,
					message: "Import test from node:test, so that every runtime can run it."
				});
			},
			CallExpression(node) {
				const path = pathOf(node.callee);
				if (path === "Deno.test") calls.push(node);
				if (!path || !focused.has(path)) return;
				report(context, {
					at: node.callee,
					message: "Remove only. Deno then skips every other test, and the command still succeeds."
				});
			},
			"Program:exit": replaceAll
		};
	}
};
// rules/tests/std-expect.ts
const others = /* @__PURE__ */ new Set([
	"@std/assert",
	"assert",
	"chai"
]);
// plugin.ts
/** The plugin. Each project turns on the rules that it wants. */
const plugin = {
	name: "okikio",
	meta: { name: "okikio" },
	rules: {
		"bare-import": bareImport,
		"benchmark-only": benchmarkOnly,
		"blind-equal": blindEqual,
		"compact": compact,
		"delay": delay,
		"every-row": everyRow,
		"exact-name": exactName,
		"export-docs": exportDocs,
		"file-extension": fileExtension,
		"file-name": fileName,
		"file-size": fileSize,
		"folder-name": folderName,
		"folder-prefix": folderPrefix,
		"guard": guard,
		"handler-pair": handlerPair,
		"inert-module": inertModule,
		"kept-result": keptResult,
		"member-access": memberAccess,
		"name-case": nameCase,
		"named-types": namedTypes,
		"namespace-export": namespaceExport,
		"no-enum": noEnum,
		"no-program": noProgram,
		"no-skill-import": noSkillImport,
		"package-import": packageImport,
		"package-url": packageUrl,
		"plain-comments": plainComments,
		"plain-ternary": plainTernary,
		"portable-test": portableTest,
		"raw-sql": rawSql,
		"root-import": rootImport,
		"schema-name": schemaName,
		"short-name": shortName,
		"std-expect": {
			meta: { type: "suggestion" },
			create(context) {
				if (!isTest(context.filename)) return {};
				return { ImportDeclaration({ source }) {
					if (!others.has(specifierOf(source.value).name)) return;
					report(context, {
						at: source,
						message: "Use expect from @std/expect."
					});
				} };
			}
		},
		"typescript": typescript,
		"useful-docs": usefulDocs
	}
};
export { plugin as default };
