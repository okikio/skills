/** Cases for the rules about React, Solid, TanStack, Zod and resources.
 *
 * Many come from the tests of the package that had the rule first. `THIRD_PARTY.md`
 * beside the plugin names each package and its license.
 */
import type { LintCase } from "./lint_cases.ts";
import { components } from "./frameworks/components.ts";
import { data } from "./frameworks/data.ts";
import { signals } from "./frameworks/solid.ts";
import { tanstack } from "./frameworks/tanstack.ts";

/** Every case of these rules. */
export const frameworks: LintCase[] = [
  ...components,
  ...tanstack,
  ...signals,
  ...data,
];
