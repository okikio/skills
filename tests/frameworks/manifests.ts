/** Manifests that tell a rule which framework a project uses. */
const manifest = (dependencies: Record<string, string>) => ({
  "package.json": JSON.stringify({ name: "@demo/page", dependencies }),
});

/** A project with a React that knows `use` and `ref` as a prop. */
export const react = manifest({ react: "^19.2.0" });
/** A project with Solid 1. The rules read Solid 2 from its imports. */
export const solid = manifest({ "solid-js": "^1.9.0" });
/** A project with Zod 4. */
export const zod = manifest({ zod: "^4.6.0" });
