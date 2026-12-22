import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type CapabilityRecordType,
  CapabilityRegistrySchema,
} from "../src/corpus.ts";
import { type BundleResult, materializeSkill } from "../src/bundle.ts";
import { verifyWorkspace } from "../src/workspace.ts";
import { readCases, writeWorkspace } from "./export_skillopt.ts";

const root = await Deno.realPath(
  join(dirname(fileURLToPath(import.meta.url)), ".."),
);
const standard = join(root, "standard");
const cases = await readCases();
/** Bound concurrent filesystem operations without sharing mutable output paths. */
const MAX_SKILL_LANES = 4;

/** Build an isolated installation once and verify every exported reference against its bytes. */
async function checkInstallation(
  skill: string,
  references: string[],
  companions: string[] = [],
): Promise<void> {
  const directory = await Deno.realPath(
    await Deno.makeTempDir({ prefix: "skillopt-matrix-" }),
  );
  try {
    const bundles: BundleResult[] = [];
    for (const id of [skill, ...companions]) {
      bundles.push(
        await materializeSkill(
          standard,
          id,
          join(
            directory,
            id === skill ? "candidate" : "companions",
            "skills",
            id,
          ),
        ),
      );
    }
    // Reuse only the installed files. Each mode gets a fresh manifest and case set.
    const check = async (
      mode: "optimize" | "evaluate" | "release",
      reference?: string,
    ) => {
      const data = join(directory, "data");
      await Deno.remove(data, { recursive: true }).catch((error) => {
        if (!(error instanceof Deno.errors.NotFound)) throw error;
      });
      await writeWorkspace({
        targetSkill: skill,
        companions,
        reference,
        mode,
        allCases: cases,
        destination: directory,
        install: () => Promise.resolve(bundles),
      });
      const verified = await verifyWorkspace(join(directory, "workspace.json"));
      if (verified.failures.length) {
        throw new Error(
          `${skill} ${mode} ${reference ?? "SKILL.md"}: ${
            verified.failures.join("\n")
          }`,
        );
      }
    };
    for (const reference of references) {
      await check("optimize", reference);
      await check("evaluate", reference);
    }
    if (!companions.length) {
      await check("optimize");
      await check("evaluate");
    }
    await check("release");
  } finally {
    await Deno.remove(directory, { recursive: true });
  }
}

const capabilities = CapabilityRegistrySchema.parse(
  JSON.parse(await Deno.readTextFile(join(root, "evals", "capabilities.json"))),
);
const references = [
  ...new Set<string>(
    capabilities.capabilities.map((item: CapabilityRecordType) =>
      `${item.skill}\0${item.reference}`
    ),
  ),
].map((item: string) => item.split("\0") as [string, string]).sort((a, b) =>
  a[0].localeCompare(b[0]) || a[1].localeCompare(b[1])
);
const referencesBySkill = Map.groupBy(references, ([skill]) => skill);

const skills: string[] = [];
for await (const entry of Deno.readDir(join(standard, "skills"))) {
  if (entry.isDirectory) skills.push(entry.name);
}
for (const skill of referencesBySkill.keys()) {
  if (!skills.includes(skill)) {
    throw new Error(`No installed skill for capability owner ${skill}`);
  }
}
skills.sort();
for (let offset = 0; offset < skills.length; offset += MAX_SKILL_LANES) {
  await Promise.all(
    skills.slice(offset, offset + MAX_SKILL_LANES).map(async (skill) => {
      const paths = (referencesBySkill.get(skill) ?? []).map(([, path]) =>
        path
      );
      await checkInstallation(skill, paths);
      console.log(`Verified ${skill} with ${paths.length} references`);
    }),
  );
}
const frozenCompositions = cases.filter((item) =>
  item.skill === "composition" && item.split === "test-frozen"
);
const topologies = [
  ...Map.groupBy(
    frozenCompositions,
    (item) =>
      [...new Set([...item.expectedSkills, ...item.forbiddenSkills])].sort()
        .join(
          "\0",
        ),
  ).entries(),
].sort(([left], [right]) => left.localeCompare(right));
let primaryCount = 0;
for (const [key, items] of topologies) {
  // Each positive primary is needed when cases share a topology but route differently.
  const targets = [...new Set(items.flatMap((item) => item.expectedSkills))]
    .sort();
  for (const target of targets) {
    const companions = key.split("\0").filter((skill) => skill !== target);
    await checkInstallation(target, [], companions);
    primaryCount++;
  }
}

console.log(
  `Validated ${references.length} capability references, ${skills.length} root routers, and ${topologies.length} frozen composition topologies across ${primaryCount} positive primaries.`,
);
