import { z } from "zod";
import { call } from "./command.ts";
import * as hash from "./hash.ts";

/** GitHub assigns positive integer PR and stack numbers within the repository. */
const NumberSchema = z.number().int().positive();

/** Keep CLI values textual until the entire ordered selection has been checked. */
const OptionsSchema = z.strictObject({
  /** Resolve the destination independently of local remotes and the active branch. */
  repo: z.string().regex(/^[a-z\d][a-z\d-]*\/(?!\.{1,2}$)[a-z\d_.-]+$/i),
  /** The full chain includes every existing member and any proposed additions. */
  pulls: z.string().regex(/^[1-9]\d*(,[1-9]\d*)+$/).transform((value) =>
    value.split(",").map(Number)
  ).pipe(z.array(NumberSchema)).refine((ids) =>
    new Set(ids).size === ids.length
  ),
  /** Omitting this digest limits the command to GET requests. */
  apply: z.string().regex(/^[0-9a-f]{64}$/).optional(),
});

/** Project provider responses onto the fields that identify each branch tip. */
const TipSchema = z.object({
  /** The short branch name determines how GitHub links adjacent PRs. */
  ref: z.string().min(1),
  /** Pin the full revision so a push invalidates a pending decision. */
  sha: z.string().regex(/^[0-9a-f]{40}$/),
});

/** Require both sides to resolve to the selected repository, rejecting forks. */
const BranchSchema = TipSchema.extend({
  /** A deleted repository has no usable branch owner. */
  repo: z.object({ full_name: z.string().min(1) }),
});

/** Retain only review links and revision evidence, excluding PR bodies and users. */
const PullSchema = z.object({
  /** Confirm the server resolved the requested PR. */
  number: NumberSchema,
  /** Closed layers need reconciliation before another registration. */
  state: z.literal("open"),
  /** A draft can be registered, but still needs a readiness review. */
  draft: z.boolean(),
  /** Give reviewers a direct link to the matching change. */
  html_url: z.string(),
  /** The bottom PR targets the integration branch. */
  base: BranchSchema,
  /** The current contributor tip becomes the next PR's base. */
  head: BranchSchema,
});

/** A single validated PR snapshot from the REST pulls endpoint. */
type PullType = z.infer<typeof PullSchema>;

/** Hash only the ordered fields we present to the reviewer. */
const PlanSchema = z.strictObject({
  /** Bind this decision to the destination selected at the command line. */
  repo: OptionsSchema.shape.repo,
  /** Complete PR identities, from the integration branch upward. */
  members: z.array(PullSchema).min(2),
  /** A new stack receives its number only after creation. */
  stackNumber: NumberSchema.nullable(),
  /** The web review page exists only after a stack has been registered. */
  stackUrl: z.url().nullable(),
  /** Verified means GitHub already reports the exact requested membership. */
  operation: z.enum(["create", "append", "verified"]),
  /** The only PR numbers that may be included in the POST. */
  additions: z.array(NumberSchema),
});

/** Discovery needs only membership, even when unrelated stacks contain closed PRs. */
const MembershipSchema = z.object({
  /** The stack number selects the detail and append endpoints. */
  number: NumberSchema,
  /** Preserve GitHub's order for comparison with the fresh detail response. */
  pull_requests: z.array(z.object({ number: NumberSchema })).min(1),
});

/** A registered stack must agree with the independently observed branch tips. */
const DetailSchema = MembershipSchema.extend({
  /** Never extend or claim readiness for a closed stack. */
  open: z.literal(true),
  /** GitHub reports the integration branch separately from the PRs. */
  base: z.object({ ref: z.string().min(1) }),
  /** Keep the bottom-to-top order and head identity of every open member. */
  pull_requests: z.array(
    PullSchema.pick({ number: true, state: true, draft: true }).extend({
      head: TipSchema,
    }),
  ).min(1),
});

/**
 * Use gh's existing authentication. Repeating a typed array field creates
 * integer entries in the JSON request body. A failed POST is never replayed.
 */
async function request(
  execute: typeof call,
  path: string,
  additions?: readonly number[],
): Promise<unknown> {
  const method = additions ? "POST" : "GET";
  const result = await execute("gh", [
    "api",
    "--hostname",
    "github.com",
    "--method",
    method,
    "--header",
    "Accept: application/vnd.github+json",
    "--header",
    "X-GitHub-Api-Version: 2026-03-10",
    path,
    ...(additions ?? []).flatMap((id) => ["-F", `pull_requests[]=${id}`]),
  ], {
    timeoutMs: 30_000,
    outputBytes: 4 * 1024 * 1024,
    env: { GH_PROMPT_DISABLED: "1" },
  });
  const context = `${method} ${path}`;
  if (result.timedOut) throw new Error(`${context} timed out.`);
  if (!result.success) {
    // Never print a provider payload or diagnostics that could include credentials.
    const status = /HTTP \d{3}/.exec(result.stderr)?.[0] ??
      `gh exit ${result.code}`;
    throw new Error(
      `${context} failed (${status}). Check gh auth status and repository access.`,
    );
  }
  if (result.stdoutTruncated) {
    throw new Error(`${context} exceeded the response limit.`);
  }
  try {
    return JSON.parse(result.stdout);
  } catch {
    throw new Error(`${context} returned invalid JSON.`);
  }
}

/** Reject ambiguous membership, including a second matching stack on a later page. */
async function membership(
  execute: typeof call,
  path: string,
  ids: readonly number[],
) {
  const seen = new Set<number>();
  let match: z.infer<typeof MembershipSchema> | null = null;
  for (let page = 1;; page++) {
    const result = await request(execute, `${path}?per_page=100&page=${page}`);
    const entries = z.array(MembershipSchema).max(100).parse(result);
    for (const entry of entries) {
      if (seen.has(entry.number)) {
        throw new Error("Stack pages changed during discovery.");
      }
      seen.add(entry.number);
      if (!entry.pull_requests.some((pr) => ids.includes(pr.number))) continue;
      if (match || entry.pull_requests.some((pr, i) => ids[i] !== pr.number)) {
        throw new Error(
          "Supply the complete existing stack in bottom-to-top order.",
        );
      }
      match = entry;
    }
    if (entries.length < 100) return match;
  }
}

/** Check adjacent refs and revisions without treating a branch name as ancestry proof. */
async function pulls(
  execute: typeof call,
  repo: string,
  ids: readonly number[],
) {
  const members: PullType[] = [];
  const refs = new Set<string>();
  // Keep at most one PR read in flight even for a long user-supplied list.
  for (const id of ids) {
    const result = await request(execute, `repos/${repo}/pulls/${id}`);
    const pr = PullSchema.parse(result);
    const url = `https://github.com/${repo}/pull/${id}`;
    if (
      pr.number !== id || pr.html_url.toLowerCase() !== url.toLowerCase() ||
      [pr.base, pr.head].some((branch) =>
        branch.repo.full_name.toLowerCase() !== repo.toLowerCase()
      )
    ) {
      throw new Error(`Expected open PR #${id} with both branches in ${repo}.`);
    }
    const parent = members.at(-1)?.head;
    if (!parent) refs.add(pr.base.ref);
    if (
      refs.has(pr.head.ref) || (parent &&
        (parent.ref !== pr.base.ref || parent.sha !== pr.base.sha))
    ) {
      throw new Error(
        `PR #${id} breaks the ordered branch chain. Refresh refs and recheck the bases.`,
      );
    }
    refs.add(pr.head.ref);
    members.push(pr);
  }
  return members;
}

/** Check the native stack directly, including its exact extent and branch revisions. */
async function verify(
  execute: typeof call,
  path: string,
  number: number,
  members: readonly PullType[],
) {
  const detail = DetailSchema.parse(
    await request(execute, `${path}/${number}`),
  );
  if (
    detail.number !== number || detail.base.ref !== members[0].base.ref ||
    detail.pull_requests.length !== members.length ||
    detail.pull_requests.some((pr, i) => {
      const expected = members[i];
      return pr.number !== expected.number || pr.draft !== expected.draft ||
        pr.head.ref !== expected.head.ref || pr.head.sha !== expected.head.sha;
    })
  ) {
    throw new Error(
      `Stack #${number} differs from the requested PRs or their current heads.`,
    );
  }
}

/**
 * Inspect a GitHub.com PR chain and register it only when the caller supplies
 * the digest of the same live plan. A confirmed prefix accepts a single append.
 * The digest detects stale reads but cannot lock other contributors out.
 * Treat any failed write or subsequent read as uncertain until rediscovery.
 */
export async function stack(input: unknown, execute: typeof call = call) {
  const options = OptionsSchema.safeParse(input);
  if (!options.success) {
    throw new Error(
      "Use --repo OWNER/REPO --pulls 1,2[,3...] with distinct IDs and optional --apply PLAN_SHA256.",
    );
  }
  const { repo, pulls: ids, apply } = options.data;
  const path = `repos/${repo}/stacks`;
  const [existing, members] = await Promise.all([
    membership(execute, path, ids),
    pulls(execute, repo, ids),
  ]);
  const count = existing?.pull_requests.length ?? 0;
  if (existing) {
    await verify(execute, path, existing.number, members.slice(0, count));
  }
  const additions = ids.slice(count);
  const update = additions.length ? "append" : "verified";
  const plan = PlanSchema.parse({
    repo,
    members,
    stackNumber: existing?.number ?? null,
    stackUrl: existing
      ? `https://github.com/${repo}/stack/${existing.number}`
      : null,
    operation: existing ? update : "create",
    additions,
  });
  const planDigest = await hash.text(JSON.stringify(plan));
  if (apply && apply !== planDigest) {
    throw new Error(
      "The stack plan changed. Inspect it again without --apply.",
    );
  }
  if (!apply || !additions.length) return { ...plan, planDigest };
  const endpoint = existing ? `${path}/${existing.number}/add` : path;
  try {
    const response = await request(execute, endpoint, additions);
    const { number } = MembershipSchema.pick({ number: true }).parse(response);
    if (existing && existing.number !== number) {
      throw new Error("GitHub returned a different stack number.");
    }
    const [current] = await Promise.all([
      pulls(execute, repo, ids),
      verify(execute, path, number, members),
    ]);
    if (JSON.stringify(current) !== JSON.stringify(members)) {
      throw new Error("The PRs changed during registration.");
    }
    const confirmed = PlanSchema.parse({
      ...plan,
      stackNumber: number,
      stackUrl: `https://github.com/${repo}/stack/${number}`,
      operation: "verified",
      additions: [],
    });
    return {
      ...confirmed,
      planDigest: await hash.text(JSON.stringify(confirmed)),
      appliedDigest: planDigest,
    };
  } catch (cause) {
    let reason = "Unknown failure.";
    if (cause instanceof Error) reason = cause.message;
    // Its message is the whole list of fields that differ.
    if (cause instanceof z.ZodError) reason = "Unexpected response shape.";
    throw new Error(
      `${reason} Registration unconfirmed. Inspect without --apply before retrying.`,
    );
  }
}
