import { parseDocument } from "yaml";
import { z } from "zod";
import {
  excluded,
  ProjectConfigSchema,
  type ProjectConfigType,
  RelatedSystemSchema,
} from "./project_config.ts";
import { git, projectChanges, projectText } from "./project_git.ts";
import { manifest, packageOwners } from "./project_imports.ts";

/** Version the shared candidates separately from consumer-owned project policy. */
const ProfilesSchema = z.strictObject({
  schemaVersion: z.literal(1),
  personal: z.array(RelatedSystemSchema),
  kaiju: z.array(RelatedSystemSchema),
});

/** Accept only GitHub owner/name pairs that form two literal URL segments. */
const RepositorySchema = z.string().regex(
  /^[a-z\d][a-z\d-]*\/(?!\.{1,2}$)[a-z\d_.-]+$/i,
);

/** A local Git repository can use SHA-1 or SHA-256 object identifiers. */
const RevisionSchema = z.string().regex(/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/);

/** Preserve the workflow file and revision needed to find an actual caller. */
const WorkflowSchema = z.strictObject({
  /** Caller in this repository. */
  file: z.string(),
  /** Owner and repository of a remote action or reusable workflow. */
  repository: RepositorySchema,
  /** Action directory or workflow path relative to the provider's root. */
  path: z.string(),
  /** Literal caller pin, which may still be a mutable tag or branch. */
  ref: z.string(),
});

/** Fields selected from GitHub's repository metadata response. */
const MetadataSchema = z.strictObject({
  repository: RepositorySchema,
  /** The API can omit either hint. Neither grants authority for this task. */
  pull: z.boolean().nullable(),
  push: z.boolean().nullable(),
});

/** An explicit read probe keeps failures separate from absent permissions. */
const GithubSchema = z.strictObject({
  /** Candidate the user selected, before any repository redirects. */
  requested: RepositorySchema,
  /** Only the repository request determines this status. */
  status: z.enum([
    "readable",
    "unavailable",
    "unauthenticated",
    "forbidden",
    "not-found",
    "rate-limited",
    "failed",
  ]),
  /** A missing user endpoint does not invalidate a successful repository read. */
  login: z.string().regex(/^[\w.-]+(?:\[bot\])?$/).nullable(),
  metadata: MetadataSchema.nullable(),
  /** Latest default branch commit, distinct from a pinned dependency. */
  head: RevisionSchema.nullable(),
});
const IdentitySchema = z.strictObject({ login: GithubSchema.shape.login });
const HeadSchema = z.strictObject({ head: RevisionSchema });

/** Serializable evidence for selecting the next source to inspect. */
export const DiscoverySchema = z.strictObject({
  schemaVersion: z.literal(1),
  /** Local evidence refers to this commit plus any working tree changes. */
  head: RevisionSchema,
  dirty: z.boolean(),
  /** Only recognized, credential-free GitHub origin identities are returned. */
  origin: RepositorySchema.nullable(),
  profile: ProjectConfigSchema.shape.profile,
  /** Project declarations replace matching profile entries, ignoring case. */
  systems: z.array(
    RelatedSystemSchema.extend({ source: z.enum(["profile", "project"]) }),
  ),
  /** An absent export map differs from an explicitly empty public surface. */
  packages: z.array(z.strictObject({
    directory: z.string(),
    name: z.string(),
    exports: z.array(z.string()).nullable(),
  })),
  /** Declared package names only. Dependency URLs and registry settings stay local. */
  dependencies: z.array(z.strictObject({
    manifest: z.string(),
    names: z.array(z.string()),
  })),
  workflows: z.array(WorkflowSchema),
  /** Paths guide follow-up reads without copying decision records into output. */
  decisions: z.array(z.string()),
  documents: z.array(z.string()),
  tools: z.strictObject({
    deno: z.string(),
    git: z.string(),
    gh: z.string().nullable(),
  }),
  /** No GitHub request occurs unless a repository was selected explicitly. */
  github: GithubSchema.nullable(),
});

/** Read profile data only when discovery runs, including in installed copies. */
async function systems(config: ProjectConfigType) {
  const path = new URL(
    "../standard/handbook/profiles/systems.json",
    import.meta.url,
  );
  const profiles = ProfilesSchema.parse(
    JSON.parse(await Deno.readTextFile(path)),
  );
  const candidates = [
    ...profiles[config.profile].map((item) => ({
      ...item,
      source: "profile" as const,
    })),
    ...config.relatedSystems.map((item) => ({
      ...item,
      source: "project" as const,
    })),
  ];
  return [
    ...new Map(
      candidates.map((entry) => [entry.repository.toLowerCase(), entry]),
    ).values(),
  ];
}

/** Omit unfamiliar remotes entirely, even when Git embeds their URL in an error. */
async function origin(root: string): Promise<string | null> {
  const url = await git(root, ["remote", "get-url", "origin"]).catch(() => "");
  const match =
    /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([^\s]+?)\/?$/i
      .exec(url.trim());
  const parsed = RepositorySchema.safeParse(match?.[1].replace(/\.git$/i, ""));
  return parsed.success ? parsed.data : null;
}

/** Only mappings can supply dependencies, jobs or workflow steps. */
function mapping(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

/** Retain npm dependency keys and Deno registry names without version strings. */
function dependencyNames(data: Record<string, unknown>): string[] {
  const names = new Set<string>();
  for (
    const group of [
      "dependencies",
      "devDependencies",
      "peerDependencies",
      "optionalDependencies",
    ]
  ) {
    for (const key of Object.keys(mapping(data[group]))) {
      if (/^(?:@[\w.-]+\/)?[\w.-]+$/.test(key)) names.add(key);
    }
  }
  for (const value of Object.values(mapping(data.imports))) {
    if (typeof value !== "string") continue;
    const match = /^(?:jsr|npm):((?:@[\w.-]+\/)?[\w.-]+)(?:@|\/|$)/.exec(value);
    if (match) names.add(match[1]);
  }
  return [...names].sort();
}

/** Read actual job and step calls, excluding comments, scripts and local actions. */
function remoteCalls(file: string, text: string) {
  const document = parseDocument(text, { logLevel: "silent" });
  if (document.errors.length) {
    throw new Error(`Invalid workflow YAML in ${file}`);
  }
  const jobs = mapping(mapping(document.toJS({ maxAliasCount: 50 })).jobs);
  const calls: z.infer<typeof WorkflowSchema>[] = [];
  for (const job of Object.values(jobs)) {
    const { steps, uses } = mapping(job);
    const values = Array.isArray(steps)
      ? steps.map((step) => mapping(step).uses)
      : [];
    for (const value of [uses, ...values]) {
      if (typeof value !== "string") continue;
      const match = /^([\w.-]+\/[\w.-]+)(?:\/([\w./-]+))?@([\w./-]+)$/.exec(
        value,
      );
      if (!match || !RepositorySchema.safeParse(match[1]).success) continue;
      calls.push({
        file,
        repository: match[1],
        path: match[2] ?? ".",
        ref: match[3],
      });
    }
  }
  return calls;
}

/** Scope GitHub calls to a fixed host and GET. Never forward CLI diagnostics. */
async function githubCommand(args: string[]) {
  try {
    const result = await new Deno.Command("gh", {
      args,
      env: { GH_PROMPT_DISABLED: "1", GH_NO_UPDATE_NOTIFIER: "1" },
      stdin: "null",
      stdout: "piped",
      stderr: "piped",
      signal: AbortSignal.timeout(15000),
    }).output();
    const decoder = new TextDecoder();
    if (result.success) return { output: decoder.decode(result.stdout).trim() };
    const code = /\bHTTP (401|403|404|429)\b/.exec(
      decoder.decode(result.stderr),
    )?.[1];
    return { code };
  } catch {
    return {};
  }
}

/** Narrow successful responses to known JSON fields before using any value. */
async function githubRead<T>(
  endpoint: string,
  query: string,
  schema: z.ZodType<T>,
) {
  const response = await githubCommand([
    "api",
    "--hostname",
    "github.com",
    "--method",
    "GET",
    endpoint,
    "--jq",
    query,
  ]);
  if (!response.output) return { data: null, code: response.code };
  try {
    const parsed = schema.safeParse(JSON.parse(response.output));
    return { data: parsed.success ? parsed.data : null };
  } catch {
    return { data: null };
  }
}

/** An optional identity or commit read can fail independently of repository access. */
async function inspectGithub(
  requested: string,
  installed: boolean,
): Promise<z.infer<typeof GithubSchema>> {
  const report: z.infer<typeof GithubSchema> = {
    requested,
    status: "unavailable",
    login: null,
    metadata: null,
    head: null,
  };
  if (!installed) return report;
  const endpoint = `repos/${requested}`;
  const [identity, repository] = await Promise.all([
    githubRead(
      "user",
      "{login:.login}",
      IdentitySchema,
    ),
    githubRead(
      endpoint,
      "{repository:.full_name,pull:.permissions.pull,push:.permissions.push}",
      MetadataSchema,
    ),
  ]);
  report.login = identity.data?.login ?? null;
  if (!repository.data) {
    switch (repository.code) {
      case "401":
        report.status = "unauthenticated";
        break;
      case "403":
        report.status = "forbidden";
        break;
      case "404":
        report.status = "not-found";
        break;
      case "429":
        report.status = "rate-limited";
        break;
      default:
        report.status = "failed";
    }
    return report;
  }
  report.metadata = repository.data;
  report.status = "readable";
  const commit = await githubRead(
    `${endpoint}/commits?per_page=1`,
    "{head:.[0].sha}",
    HeadSchema,
  );
  report.head = commit.data?.head ?? null;
  return report;
}

/**
 * Inspect a Git working tree without cloning dependencies or executing manifests.
 * A selected GitHub repository must already occur in the local evidence or profile.
 * Results describe declared relationships and observed reads, never write authority.
 */
export async function discover(
  root: string,
  config: ProjectConfigType,
  requested?: string,
): Promise<z.infer<typeof DiscoverySchema>> {
  const [head, remote, candidates, gitVersion, ghVersion] = await Promise.all([
    git(root, ["rev-parse", "--verify", "HEAD"]),
    origin(root),
    systems(config),
    git(root, ["--version"]),
    githubCommand(["--version"]),
  ]);
  const changes = await projectChanges(root, head.trim());
  const files = changes.files.filter((path) => !excluded(path, config));
  const owners = await packageOwners(root, files, config);
  const workflows: z.infer<typeof WorkflowSchema>[] = [];
  const dependencies: z.infer<typeof DiscoverySchema>["dependencies"] = [];
  for (const path of files) {
    const workflow = /^\.github\/workflows\/[^/]+\.ya?ml$/.test(path);
    if (!workflow && !/(?:^|\/)(?:package\.json|deno\.jsonc?)$/.test(path)) {
      continue;
    }
    const text = await projectText(root, path);
    if (text === undefined) continue;
    if (workflow) workflows.push(...remoteCalls(path, text));
    else {dependencies.push({
        manifest: path,
        names: dependencyNames(manifest(text, path)),
      });}
  }
  const gh = /^gh version ([\w.+-]+)/.exec(ghVersion.output ?? "")?.[1] ?? null;
  if (requested !== undefined) {
    const repositories = [
      remote,
      ...[...candidates, ...workflows].map((item) => item.repository),
    ];
    if (
      !RepositorySchema.safeParse(requested).success ||
      !repositories.some((item) =>
        item?.toLowerCase() === requested.toLowerCase()
      )
    ) {
      throw new Error("Select a GitHub repository reported by local discovery");
    }
  }
  return DiscoverySchema.parse({
    schemaVersion: 1,
    head: head.trim(),
    dirty: changes.changed.length > 0,
    origin: remote,
    profile: config.profile,
    systems: candidates,
    packages: owners.map(({ directory, name, exports }) => ({
      directory,
      name,
      exports: exports ? Object.keys(exports).sort() : null,
    })),
    dependencies,
    workflows,
    decisions: files.filter((path) =>
      /(?:^|\/)(?:adrs?|decisions)\/.*\.md$/i.test(path)
    ),
    documents: files.filter((path) =>
      /(?:^|\/)(?:README\.md|AGENTS\.md|CODEOWNERS|CONTRIBUTING\.md)$/i.test(
        path,
      )
    ),
    tools: { deno: Deno.version.deno, git: gitVersion.trim(), gh },
    github: requested === undefined
      ? null
      : await inspectGithub(requested, gh !== null),
  });
}
