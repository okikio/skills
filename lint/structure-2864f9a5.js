import { existsSync, globSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { applyEdits, findNodeAtLocation, getNodeValue, modify, parseTree } from "jsonc-parser";
import { fields, isBenchmark, isCode, nameOf, specifierOf } from "./imports-e1523352.js";
import { parse } from "smol-toml";
import { isMap, isScalar, parseDocument } from "yaml";
// structure/packages.ts
/** Rules for `package.json`, `pnpm-workspace.yaml` and `deno.jsonc`.
* @module
* One file owns each version: the catalog for an outside package, the workspace
* for our own, and `package.json` for npm packages that Deno also loads.
*/
/** The parts of a manifest that install a package. */
const groups = [
	"dependencies",
	"devDependencies",
	"optionalDependencies"
];
const plainCatalog = "catalog:";
/** How a version starts when no catalog can own it. */
const elsewhere = [
	"catalog:",
	"file:",
	"git+",
	"git:",
	"github:",
	"http:",
	"https:",
	"link:",
	"patch:",
	"portal:",
	"workspace:"
];
/** Return the replacement that adds one JSON value, and keeps the rest as it is. */
function add({ text }, path, value) {
	const formattingOptions = {
		insertSpaces: !text.includes("\n	"),
		tabSize: 2,
		eol: "\n"
	};
	const edits = modify(text, [...path], value, { formattingOptions });
	return {
		start: 0,
		end: text.length,
		text: applyEdits(text, edits)
	};
}
/** Return the replacement of one string value. */
function put({ text }, path, value) {
	const tree = parseTree(text);
	const node = tree && findNodeAtLocation(tree, [...path]);
	if (!node) return;
	const { offset: start, length } = node;
	return {
		start,
		end: start + length,
		text: JSON.stringify(value)
	};
}
/** Read every catalog that has entries. */
function catalogs({ workspace }) {
	const plain = fields(workspace?.value.catalog);
	const own = plain.entries ? {
		path: ["catalog", "entries"],
		entries: fields(plain.entries)
	} : {
		path: ["catalog"],
		entries: plain
	};
	const named = Object.entries(fields(workspace?.value.catalogs)).map(([name, value]) => ({
		name,
		path: ["catalogs", name],
		entries: fields(value)
	}));
	return Object.keys(own.entries).length ? [{
		name: "default",
		...own
	}, ...named] : named;
}
const dependenciesOf = ({ manifest }) => groups.flatMap((group) => Object.entries(fields(manifest.value[group])).flatMap(([name, version]) => typeof version === "string" ? [{
	manifest,
	group,
	name,
	version
}] : []));
/** Take the version of an outside package from the catalog, and our own packages
* from the workspace. Two members can then never load two versions by accident. */
function catalog(project) {
	if (!project.workspace) return [];
	const known = catalogs(project);
	const names = new Set(project.members.map(({ name }) => name));
	function check({ manifest, group, name, version }) {
		if (elsewhere.some((start) => version.startsWith(start))) return [];
		const at = [group, name];
		const place = {
			path: manifest.path,
			line: manifest.lineOf(at)
		};
		if (names.has(name)) return [{
			...place,
			rule: "workspace-version",
			message: `${name} is in this workspace. Write "workspace:*", or pnpm can download another copy.`,
			fix: put(manifest, at, "workspace:*")
		}];
		if (known.length === 0) return [];
		const found = known.find(({ entries }) => name in entries);
		if (!found) return [{
			...place,
			rule: "catalog",
			message: `Put ${name} ${version} in the catalog of pnpm-workspace.yaml, and write "catalog:" here.`
		}];
		const owner = found.name === "default" ? plainCatalog : plainCatalog + found.name;
		const listed = found.entries[name];
		const ask = `Write "${owner}" for ${name}.`;
		return [listed === version ? {
			...place,
			rule: "catalog",
			message: ask,
			fix: put(manifest, at, owner)
		} : {
			...place,
			rule: "catalog",
			message: `${ask} The catalog has ${listed}, not ${version}.`
		}];
	}
	return project.members.flatMap(dependenciesOf).flatMap(check);
}
/** Return the catalog that a version names. Another version still names the default
* one: `catalog` asks for that, and one mistake is one finding. */
function catalogOf(version) {
	const text = String(version);
	if (!text.startsWith(plainCatalog)) return "default";
	return text.slice(8) || "default";
}
/** Report a catalog entry that nobody uses. `unused: prune` lets pnpm remove it.
* Updates and audits still read it. */
function unusedCatalog(project) {
	const { workspace } = project;
	if (!workspace) return [];
	const installed = project.members.flatMap(({ manifest: { value } }) => [...groups, "peerDependencies"].flatMap((group) => Object.entries(fields(value[group]))));
	const replaced = Object.entries(fields(workspace.value.overrides)).filter(([, version]) => String(version).startsWith(plainCatalog));
	const used = new Set([...installed, ...replaced].map(([name, version]) => `${catalogOf(version)} ${name}`));
	return catalogs(project).flatMap(({ name: group, path, entries }) => Object.keys(entries).filter((name) => !used.has(`${group} ${name}`)).map((name) => ({
		rule: "catalog-unused",
		path: workspace.path,
		line: workspace.lineOf([...path, name]),
		message: `No package uses ${name} from the ${group} catalog. Remove it.`
	})));
}
/** Whether an import says only the version of a package. An alias or a part of a
* package has no place in `package.json`. */
function isPackage(name, value) {
	const { scheme, name: target, path } = specifierOf(value);
	return scheme === "npm:" && target === name && path === "";
}
/** Report an npm package in `deno.json` beside a `package.json`. Two files then
* own one version. */
function denoImports(project) {
	return project.deno.filter(({ path }) => existsSync(join(project.root, dirname(path), "package.json"))).flatMap((source) => Object.entries(fields(source.value.imports)).filter(([name, value]) => typeof value === "string" && isPackage(name, value)).map(([name]) => ({
		rule: "deno-npm",
		path: source.path,
		line: source.lineOf(["imports", name]),
		message: `Declare ${name} in the package.json beside this file. Deno reads it from there.`
	})));
}
/** Return each file that an `exports` value names, with its conditions. */
function targets(value, at) {
	if (typeof value === "string") return [{
		file: value,
		at
	}];
	return Object.entries(fields(value)).flatMap(([key, item]) => targets(item, [...at, key]));
}
/** Whether a file must be there before a build. A build writes `dist`. */
const isSource = (file) => file.startsWith("./") && !file.includes("*") && !file.startsWith("./dist/") && !file.startsWith("./build/");
/** Check the order of the conditions of each export. */
function exportOrder({ path, value, lineOf }) {
	return Object.entries(fields(value.exports)).flatMap(([name, item]) => {
		const order = Object.keys(fields(item));
		const place = {
			rule: "export-order",
			path,
			line: lineOf(["exports", name])
		};
		const isTypesLate = order.includes("types") && order[0] !== "types";
		const isDefaultEarly = order.includes("default") && order.at(-1) !== "default";
		return [...isTypesLate ? [{
			...place,
			message: "Put types first. TypeScript takes the first condition that fits."
		}] : [], ...isDefaultEarly ? [{
			...place,
			message: "Put default last. Nothing after it is ever read."
		}] : []];
	});
}
/** Check that a package which somebody can publish says enough about itself. */
function publishFields({ deno }, { folder, manifest: { path, value } }) {
	if (value.private === true || !value.name || folder === "") return [];
	const isChosen = fields(value.publishConfig).directory !== void 0 || deno.some((item) => dirname(item.path) === folder && item.value.publish !== void 0);
	const wanted = [
		"license",
		"exports",
		"sideEffects"
	];
	if (!isChosen) wanted.splice(2, 0, "files");
	const missing = wanted.filter((field) => value[field] === void 0);
	if (missing.length === 0) return [];
	return [{
		rule: "publish-fields",
		path,
		line: 1,
		message: `A published package also needs ${missing.join(", ")}. If nobody publishes it, add "private": true.`
	}];
}
/** Check what a package gives to others: ES modules, files that exist, and a
* `types` condition that TypeScript reads before the code. */
function manifest(project) {
	return project.members.flatMap((member) => {
		const { folder, manifest: source } = member;
		const { value, path } = source;
		const found = [];
		if (value.type !== "module") found.push({
			rule: "es-module",
			path,
			line: source.lineOf(["type"]),
			message: "Add \"type\": \"module\". Without it, Node reads a .js file as CommonJS.",
			fix: add(source, ["type"], "module")
		});
		if (folder === "" && project.members.length > 1 && value.private !== true) found.push({
			rule: "private-root",
			path,
			line: 1,
			message: "Add \"private\": true, so nobody publishes the workspace itself.",
			fix: add(source, ["private"], true)
		});
		const absent = targets(value.exports, ["exports"]).filter(({ file }) => isSource(file) && !existsSync(join(project.root, folder, file))).map(({ file, at }) => ({
			rule: "export-file",
			path,
			line: source.lineOf(at),
			message: `${file} does not exist.`
		}));
		return [
			...found,
			...absent,
			...exportOrder(source),
			...publishFields(project, member)
		];
	});
}
// structure/source.ts
/** Read one file, and find the line of a value in it.
* @module
* Each format has its own parser, and the parser knows where a value stands. A
* search for the name would find it in a comment or under another key.
*/
/** Return the line of a position. Lines start at 1. */
const lineAt = (text, index) => text.slice(0, Math.max(index, 0)).split("\n").length;
/** Read JSON with comments. */
const json = (text) => {
	const errors = [];
	const tree = parseTree(text, errors, { allowTrailingComma: true });
	const [first] = errors;
	if (first) throw new SyntaxError(`Line ${lineAt(text, first.offset)} is not JSON.`);
	return {
		value: fields(tree && getNodeValue(tree)),
		lineOf(at) {
			const node = tree && findNodeAtLocation(tree, [...at]);
			return node ? lineAt(text, node.offset) : 1;
		}
	};
};
/** Read YAML. */
const yaml = (text) => {
	const document = parseDocument(text);
	if (document.errors[0]) throw document.errors[0];
	return {
		value: fields(document.toJS()),
		lineOf(at) {
			const around = document.getIn(at.slice(0, -1), true);
			if (!isMap(around)) return 1;
			const key = around.items.map((item) => item.key).find((item) => isScalar(item) && String(item.value) === at.at(-1));
			return isScalar(key) ? lineAt(text, key.range?.[0] ?? 0) : 1;
		}
	};
};
/** Read TOML. Its parser gives no positions, so this finds the line that starts with
* the last name of the path, or its table. */
const toml = (text) => ({
	value: fields(parse(text)),
	lineOf(at) {
		const name = at.at(-1) ?? "";
		const starts = [
			`[${at.join(".")}]`,
			`${name} `,
			`${name}=`,
			`"${name}"`
		];
		const index = text.split("\n").findIndex((line) => starts.some((start) => line.trimStart().startsWith(start)));
		return Math.max(index, 0) + 1;
	}
});
/** Read a script. It has lines and no values. */
const script = () => ({
	value: {},
	lineOf: () => 1
});
// structure/project.ts
/** Read the manifests, tasks and workflows of one repository.
* @module
* Every rule gets the same project, so each file is read once. A file that cannot
* be parsed is a finding of its own, because no other tool may read it either.
*/
/** Folders that hold copies, results and other people's code. */
const skipped = /* @__PURE__ */ new Set([
	"node_modules",
	"vendor",
	"dist",
	"build",
	"coverage",
	"fixtures",
	"history",
	".git",
	".agents",
	".claude",
	".dist",
	".tmp"
]);
/** Write a path with `/`, on every system. */
const slashed = (path) => path.replaceAll("\\", "/");
/** Return the strings of a value that is one string or a list. */
const strings = (value) => [value].flat().filter((item) => typeof item === "string");
const withoutSlash = (path) => path.endsWith("/") ? path.slice(0, -1) : path;
/** Find files below a folder, sorted. Copies and results are left out. */
function find(root, pattern) {
	const isSkipped = (path) => slashed(path).split("/").some((part) => skipped.has(part));
	return globSync(pattern, {
		cwd: root,
		exclude: isSkipped
	}).map(slashed).filter((path) => statSync(join(root, path)).isFile()).sort();
}
/** List the manifests of a workspace: the root, and each folder that it names. */
function manifests(root, listed) {
	const at = (folder) => `${withoutSlash(folder)}/package.json`;
	const kept = listed.filter((item) => !item.startsWith("!")).map(at);
	const dropped = listed.filter((item) => item.startsWith("!")).map((item) => at(item.slice(1)));
	const out = new Set(dropped.length ? find(root, dropped) : []);
	return find(root, ["package.json", ...kept]).filter((path) => !out.has(path));
}
/** Return the commands of a value. A parser gives the place of the value and not of
* a line in it, so this looks for the first line of the command itself. */
const commandsOf = (source, value) => strings(value).map((text) => {
	const [first = ""] = text.trim().split("\n");
	const place = [first, JSON.stringify(first).slice(1, -1)].map((item) => source.text.indexOf(item));
	return {
		path: source.path,
		line: lineAt(source.text, Math.max(...place)),
		text
	};
});
/** Return the commands of a list of tasks. `field` holds the text of each one. */
const taskCommands = (source, field) => Object.values(fields(source.value.tasks)).flatMap((task) => commandsOf(source, typeof task === "string" ? task : fields(task)[field]));
/** Return the commands of a workflow. */
const stepCommands = (source) => Object.values(fields(source.value.jobs)).flatMap((job) => {
	const { steps } = fields(job);
	if (!Array.isArray(steps)) return [];
	return steps.flatMap((step) => commandsOf(source, fields(step).run));
});
/** Return each line of a script that is no comment. */
const lineCommands = ({ path, text }) => text.split("\n").map((line, index) => ({
	path,
	line: index + 1,
	text: line
})).filter(({ text: line }) => line.trim() && !line.startsWith("#"));
/** Read a project. It changes nothing, and it starts no program. */
function read(root) {
	const invalid = /* @__PURE__ */ new Map();
	function load(path, parse) {
		const text = readFileSync(join(root, path), "utf8");
		try {
			return {
				path,
				text,
				...parse(text)
			};
		} catch (error) {
			const reason = error instanceof Error ? error.message.split("\n", 1)[0] : "";
			invalid.set(path, {
				rule: "valid-file",
				path,
				line: 1,
				message: `No tool can read this file. ${reason}`
			});
			return {
				path,
				text,
				...script(text)
			};
		}
	}
	const all = (pattern, parse) => find(root, pattern).map((path) => load(path, parse));
	const [workspace] = all("pnpm-workspace.yaml", yaml);
	const own = existsSync(join(root, "package.json")) ? strings(load("package.json", json).value.workspaces) : [];
	const members = manifests(root, [...strings(workspace?.value.packages), ...own]).map((path) => {
		const manifest = load(path, json);
		const folder = dirname(path);
		return {
			folder: folder === "." ? "" : folder,
			name: String(manifest.value.name ?? ""),
			manifest
		};
	});
	const deno = all("**/deno.{json,jsonc}", json);
	const mise = all(["**/{mise,.mise}.toml", "**/{.mise,mise,.config/mise}/config.toml"], toml);
	const tasks = all(["{.mise,mise}/tasks/**/*", ".config/mise/tasks/**/*"], script);
	const workflows = all(".github/workflows/*.{yml,yaml}", yaml);
	return {
		root,
		members,
		workspace,
		deno,
		mise,
		tasks,
		workflows,
		commands: [
			...members.flatMap(({ manifest }) => Object.values(fields(manifest.value.scripts)).flatMap((text) => commandsOf(manifest, text))),
			...deno.flatMap((source) => taskCommands(source, "command")),
			...mise.flatMap((source) => taskCommands(source, "run")),
			...workflows.flatMap(stepCommands),
			...tasks.flatMap(lineCommands)
		],
		invalid: [...invalid.values()]
	};
}
// structure/tasks.ts
/** Rules for Mise, for the commands of a project, and for its workflows.
* @module
*/
/** The places where Mise reads the config of the root. */
const rootConfigs = new Set([
	"mise.toml",
	".mise.toml",
	"mise/config.toml",
	".mise/config.toml"
].flatMap((path) => [path, `.config/${path}`]));
/** Keep one Mise config for the whole repository. A second one can pick another
* version of a tool, and the folder that a person stands in decides which. */
const oneConfig = ({ mise }) => mise.filter(({ path }) => !rootConfigs.has(path)).map(({ path }) => ({
	rule: "one-mise-config",
	path,
	line: 1,
	message: "Move this into the mise.toml of the root. A second config can choose other tool versions."
}));
/** Report a tool that follows `latest` without a lock file. */
function toolVersion({ root, mise }) {
	if (existsSync(join(root, "mise.lock"))) return [];
	return mise.filter(({ path }) => rootConfigs.has(path)).flatMap((source) => Object.entries(fields(source.value.tools)).filter(([, item]) => item === "latest" || fields(item).version === "latest").map(([name]) => ({
		rule: "tool-version",
		path: source.path,
		line: source.lineOf(["tools", name]),
		message: `Name the version of ${name}, or commit mise.lock. Otherwise each machine installs another one.`
	})));
}
/** Return the settings that a script gives to Mise: `description` for
* `#MISE description="Lint"`. Mise also reads `//MISE` and `# [MISE]`. */
function miseFields(text) {
	const names = text.split("\n").flatMap((line) => {
		const mark = ["#", "//"].find((item) => line.startsWith(item));
		if (!mark) return [];
		const rest = line.slice(mark.length).trimStart();
		const start = ["MISE ", "[MISE] "].find((item) => rest.startsWith(item));
		if (!start) return [];
		return [rest.slice(start.length).split("=", 1)[0]?.trim() ?? ""];
	});
	return new Set(names);
}
/** Words and marks that open or close a block, so they are no command. */
const blocks = /* @__PURE__ */ new Set([
	"fi",
	"done",
	"esac",
	"else",
	"elif",
	"}",
	")"
]);
const shells = /* @__PURE__ */ new Set(["bash", "zsh"]);
/** Count the commands of a shell script at the outer level. A script with one
* command already ends with the result of that command. */
const commandsIn = (text) => text.replaceAll("\\\n", " ").split("\n").filter((line) => {
	const [word = ""] = line.split(" ", 1);
	return word !== "" && !word.startsWith("#") && !blocks.has(word) && !word.startsWith("}") && line.trimStart() === line;
}).length;
/** Whether a script ends at the first failure, or keeps each one with `|| failed=1`
* and exits with the result. */
function stops(text) {
	const lines = text.split("\n").map((line) => line.trim());
	const flags = lines.filter((line) => line.startsWith("set -")).map((line) => line.slice(5).split(" ", 1)[0] ?? "");
	if (flags.some((item) => item.includes("e"))) return true;
	return flags.some((item) => item.includes("u")) && lines.some((line) => {
		const [, kept = ""] = line.split("||");
		return kept.includes("=");
	});
}
/** Check what Mise needs to show and run a file task. */
const taskFile = ({ root, tasks }) => tasks.flatMap(({ path, text }) => {
	const found = [];
	const add = (message, fix) => void found.push({
		rule: "task-file",
		path,
		line: 1,
		message,
		fix
	});
	const [head = ""] = text.split("\n", 1);
	if (!head.startsWith("#!")) add("Start with a shebang, such as #!/usr/bin/env bash.");
	if ((statSync(join(root, path)).mode & 73) === 0) add(`Mise lists only a file that can run: chmod +x ${path}`);
	if (!miseFields(text).has("description")) add("Add #MISE description=\"…\". A person reads it in the list of `mise tasks`.");
	if (head.slice(2).split(" ").some((word) => shells.has(basename(word))) && commandsIn(text) > 1 && !stops(text)) add("Add set -euo pipefail, or set -uo pipefail and `|| failed=1` after each command. The task goes on after a failure now.");
	return found;
});
/** Report `outputs` without `sources`. Mise then cannot know that the result is old. */
function taskCache({ mise, tasks }) {
	const problem = {
		rule: "task-cache",
		message: "This task has outputs and no sources, so Mise cannot know when the result is old. Name both."
	};
	const inConfigs = mise.flatMap((source) => Object.entries(fields(source.value.tasks)).filter(([, item]) => {
		const task = fields(item);
		return task.outputs !== void 0 && task.sources === void 0;
	}).map(([name]) => ({
		...problem,
		path: source.path,
		line: source.lineOf(["tasks", name])
	})));
	const inFiles = tasks.filter(({ text }) => {
		const settings = miseFields(text);
		return settings.has("outputs") && !settings.has("sources");
	}).map(({ path }) => ({
		...problem,
		path,
		line: 1
	}));
	return [...inConfigs, ...inFiles];
}
/** Marks that a shell or a glob reads: the word then stands for more than one file. */
const patternMarks = [
	"*",
	"{",
	"$",
	"<",
	"["
];
/** What ends a word in a command, a quote or an option such as `--file=` included. */
const separators = /* @__PURE__ */ new Set([
	" ",
	"\n",
	"	",
	"'",
	"\"",
	"`",
	"="
]);
/** Split a command into its words, each with its position. */
function* wordsIn(text) {
	let start = 0;
	for (let at = 0; at <= text.length; at++) {
		if (at < text.length && !separators.has(text[at] ?? "")) continue;
		if (at > start) yield {
			word: text.slice(start, at),
			start
		};
		start = at + 1;
	}
}
/** Whether a word names one test or one benchmark. */
function isOneFile(word) {
	if (patternMarks.some((mark) => word.includes(mark)) || !isCode(word)) return false;
	const { stem, roles } = nameOf(word);
	const role = roles.at(-1) ?? stem.slice(stem.lastIndexOf("_") + 1);
	return [
		"test",
		"spec",
		"bench"
	].includes(role);
}
/** Report a command that names one test or benchmark. The next file that somebody
* adds would never run, and nobody would see it. */
const glob = ({ commands }) => commands.flatMap(({ path, line, text }) => [...wordsIn(text)].filter(({ word }) => isOneFile(word)).map(({ word, start }) => ({
	rule: "glob",
	path,
	line: line + text.slice(0, start).trimStart().split("\n").length - 1,
	message: `Select files with a pattern, not by name (${word}). A new file must run without a change here.`
})));
/** Report an action that lives in the repository. A Mise task runs on every
* machine; an action runs only on GitHub. */
const ownAction = ({ root }) => globSync(".github/actions/**/action.{yml,yaml}", { cwd: root }).map((path) => ({
	rule: "own-action",
	path: slashed(path),
	line: 1,
	message: "Make this a Mise task. A person can then run the same steps on their own machine."
}));
/** Report a workflow without a time limit or with rights that nobody listed.
* GitHub lets a job run for six hours. */
const workflow = ({ workflows }) => workflows.flatMap((source) => {
	const { path, value } = source;
	const jobs = Object.entries(fields(value.jobs));
	const endless = jobs.filter(([, item]) => {
		const job = fields(item);
		return job.uses === void 0 && job["timeout-minutes"] === void 0;
	}).map(([name]) => ({
		rule: "job-timeout",
		path,
		line: source.lineOf(["jobs", name]),
		message: `Give the job ${name} timeout-minutes. The default is six hours.`
	}));
	if (value.permissions !== void 0 || jobs.every(([, job]) => fields(job).permissions !== void 0)) return endless;
	return [...endless, {
		rule: "workflow-permissions",
		path,
		line: 1,
		message: "Add permissions, such as contents: read. The default can write to the repository."
	}];
});
/** Return the pattern of a folder in `include`. TypeScript reads everything below. */
function patternOf(item) {
	if (item.includes("*") || item.includes(".")) return item;
	return item.endsWith("/") ? `${item}**/*` : `${item}/**/*`;
}
/** Report a TypeScript project that also checks benchmarks. Tests own correctness,
* so a benchmark has nothing that a type check could protect. */
function benchTypes({ root }) {
	if (find(root, "**/*.bench.ts").length === 0) return [];
	return find(root, "**/tsconfig*.json").filter((path) => {
		const { value } = json(readFileSync(join(root, path), "utf8"));
		if (strings(value.exclude).some((item) => item.includes(".bench."))) return false;
		return strings(value.include).some((item) => find(root, slashed(join(dirname(path), patternOf(item)))).some(isBenchmark));
	}).map((path) => ({
		rule: "bench-types",
		path,
		line: 1,
		message: "Add \"**/*.bench.ts\" to exclude. A test owns the result; a benchmark only measures."
	}));
}
// structure/mod.ts
/** Check the files that a code linter cannot read: manifests, the pnpm catalog,
* Deno and Mise configs, tasks and workflows.
* @module
*/
const rules = [
	catalog,
	unusedCatalog,
	denoImports,
	manifest,
	oneConfig,
	toolVersion,
	taskFile,
	taskCache,
	glob,
	ownAction,
	workflow,
	benchTypes
];
/** Return every finding of a repository, in the order of its files. It writes
* nothing. `root` is the folder with the root manifest. */
function check(root, { off = [] } = {}) {
	const project = read(resolve(root));
	return [...project.invalid, ...rules.flatMap((rule) => rule(project))].filter(({ rule }) => !off.includes(rule)).sort((left, right) => left.path.localeCompare(right.path) || left.line - right.line);
}
/** Repair what has one right answer, and return what is left for a person. Each
* round applies one repair to a file, because a repair moves the text after it. */
function fix(root, options) {
	for (;;) {
		const found = check(root, options);
		const next = /* @__PURE__ */ new Map();
		for (const item of found) if (item.fix && !next.has(item.path)) next.set(item.path, item);
		if (next.size === 0) return found;
		for (const { path, fix: edit } of next.values()) {
			if (!edit) continue;
			const file = join(resolve(root), path);
			const text = readFileSync(file, "utf8");
			writeFileSync(file, text.slice(0, edit.start) + edit.text + text.slice(edit.end));
		}
	}
}
export { check, fix };
